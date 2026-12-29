package ch.heywalter.app;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.system.ErrnoException;
import android.system.Os;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileDescriptor;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.FutureTask;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.zip.GZIPInputStream;

/**
 * The site's files in the app: the pages, the scripts and the hikes' data come from the phone, under the site's own
 * address; the forecasts, and what isn't here, from the site. The files are those packed in the APK
 * (android/site_files_for_app.py) and, once the site has a later version, those that changed, downloaded in the background into
 * `folder` under their hash. A version is used as a whole, from the next start on, so its files always fit together.
 */
class Site {

    private static final String TAG = "WalterSite";
    private static final String HOST = "heywalter.ch";
    private static final String ADDRESS = "https://" + HOST + "/";
    private static final long MOBILE_DATA_BYTES = 20_000_000; // an update larger than this waits for Wi-Fi
    private static final int DOWNLOADS = 8; // at once
    private static final AtomicBoolean updating = new AtomicBoolean(); // by any Site: one update at a time

    private static final Map<String, String> TYPES = new HashMap<>();

    static {
        TYPES.put("html", "text/html");
        TYPES.put("js", "text/javascript");
        TYPES.put("mjs", "text/javascript");
        TYPES.put("css", "text/css");
        TYPES.put("json", "application/json");
        TYPES.put("geojson", "application/geo+json");
        TYPES.put("webmanifest", "application/manifest+json");
        TYPES.put("svg", "image/svg+xml");
        TYPES.put("png", "image/png");
        TYPES.put("jpg", "image/jpeg");
        TYPES.put("webp", "image/webp");
        TYPES.put("wasm", "application/wasm");
        TYPES.put("woff2", "font/woff2");
        TYPES.put("xml", "application/xml");
        TYPES.put("md", "text/markdown");
    }

    /** A version of the site: files.txt */
    private static class Version {

        long time = 0; // its commit's
        final Map<String, String> hashes = new HashMap<>(); // of each path
        final Map<String, Long> sizes = new HashMap<>(); // of each hash
        final Map<String, String> paths = new HashMap<>(); // one with each hash
    }

    /** Where a file is in the APK */
    private static class Place {

        long offset;
        long length;
        boolean zipped;
    }

    private static class Loaded {

        Version version = new Version();
        final Map<String, Place> places = new HashMap<>();
        AssetFileDescriptor pack;
    }

    private final Context context;
    private final File folder;
    private final FutureTask<Loaded> loading = new FutureTask<>(this::load);
    private volatile boolean newer = false;

    Site(Context context) {
        this.context = context.getApplicationContext();
        folder = new File(this.context.getNoBackupFilesDir(), "site");
        new Thread(loading, "site-load").start();
    }

    /** A later version is ready, for the next Site */
    boolean hasNewer() {
        return newer;
    }

    // --- Answering the page ---

    /** The file from the phone, or null: to ask the site */
    WebResourceResponse answer(WebResourceRequest request) {
        Uri url = request.getUrl();
        if (!"GET".equals(request.getMethod()) || !"https".equals(url.getScheme()) || !HOST.equals(url.getHost())) return null;
        String path = url.getPath() == null || url.getPath().length() <= 1 ? "index.html" : url.getPath().substring(1);
        try {
            Loaded site = loading.get();
            String hash = site.version.hashes.get(path);
            if (hash == null) return null;
            InputStream content = open(site, hash);
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            String type = TYPES.getOrDefault(path.substring(path.lastIndexOf('.') + 1), "application/octet-stream");
            String charset = type.startsWith("text/") || type.contains("json") ? "utf-8" : null;
            long size = site.version.sizes.get(hash);
            long[] range = range(request, size);
            if (range == null) return new WebResourceResponse(type, charset, 200, "OK", headers, content);
            headers.put("Accept-Ranges", "bytes");
            headers.put("Content-Range", "bytes " + range[0] + "-" + range[1] + "/" + size);
            // The WebView itself skips to the first byte asked for, but doesn't stop at the last
            return new WebResourceResponse(type, charset, 206, "Partial Content", headers, new Start(content, range[1] + 1));
        } catch (IOException | ExecutionException e) {
            Log.w(TAG, path + ": from the site instead", e);
            return null;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        }
    }

    /** The first and the last byte asked for (`bytes=from-to` or `bytes=from-`), or null: the whole file */
    private static long[] range(WebResourceRequest request, long size) {
        for (Map.Entry<String, String> header : request.getRequestHeaders().entrySet()) {
            if (!header.getKey().equalsIgnoreCase("range")) continue;
            java.util.regex.Matcher asked = java.util.regex.Pattern.compile("bytes=(\\d+)-(\\d*)").matcher(header.getValue());
            if (!asked.matches()) return null;
            long from = Long.parseLong(asked.group(1));
            long to = asked.group(2).isEmpty() ? size - 1 : Math.min(Long.parseLong(asked.group(2)), size - 1);
            return from > to ? null : new long[] { from, to };
        }
        return null;
    }

    private InputStream open(Loaded site, String hash) throws IOException {
        Place place = site.places.get(hash);
        if (place == null) return new FileInputStream(new File(folder, hash));
        InputStream part = new Part(site.pack.getFileDescriptor(), site.pack.getStartOffset() + place.offset, place.length);
        return place.zipped ? new GZIPInputStream(part, 1 << 16) : part;
    }

    /** A part of a file that many read at once: each read says where, so they don't move each other's position */
    private static class Part extends InputStream {

        private final FileDescriptor file;
        private final long end;
        private long at;

        Part(FileDescriptor file, long start, long length) {
            this.file = file;
            at = start;
            end = start + length;
        }

        @Override
        public int read() throws IOException {
            byte[] one = new byte[1];
            return read(one, 0, 1) < 0 ? -1 : one[0] & 0xff;
        }

        @Override
        public int read(byte[] to, int offset, int length) throws IOException {
            if (length == 0) return 0;
            if (at >= end) return -1;
            try {
                int n = Os.pread(file, to, offset, (int) Math.min(length, end - at), at);
                if (n <= 0) return -1;
                at += n;
                return n;
            } catch (ErrnoException e) {
                throw new IOException(e);
            }
        }

        @Override
        public long skip(long n) {
            long skipped = Math.max(0, Math.min(n, end - at));
            at += skipped;
            return skipped;
        }

        @Override
        public int available() {
            return (int) Math.min(end - at, Integer.MAX_VALUE);
        }
    }

    /** The first bytes of a stream */
    private static class Start extends FilterInputStream {

        private long left;

        Start(InputStream in, long length) {
            super(in);
            left = length;
        }

        @Override
        public int read() throws IOException {
            int b = left > 0 ? in.read() : -1;
            if (b >= 0) left--;
            return b;
        }

        @Override
        public int read(byte[] to, int offset, int length) throws IOException {
            if (left <= 0) return -1;
            int n = in.read(to, offset, (int) Math.min(length, left));
            if (n > 0) left -= n;
            return n;
        }

        @Override
        public long skip(long n) throws IOException {
            long skipped = in.skip(Math.min(n, left));
            left -= skipped;
            return skipped;
        }

        @Override
        public int available() throws IOException {
            return (int) Math.min(in.available(), left);
        }
    }

    // --- The version in use ---

    private Loaded load() {
        Loaded site = new Loaded();
        try {
            site.pack = context.getAssets().openFd("site.pack");
            try (BufferedReader lines = reader(context.getAssets().open("pack.txt"))) {
                for (String line; (line = lines.readLine()) != null; ) {
                    String[] parts = line.split(" ");
                    Place place = new Place();
                    place.offset = Long.parseLong(parts[1]);
                    place.length = Long.parseLong(parts[2]);
                    place.zipped = parts[3].equals("1");
                    site.places.put(parts[0], place);
                }
            }
            site.version = read(context.getAssets().open("files.txt"));
        } catch (IOException e) {
            Log.w(TAG, "no files in this APK (`just android` packs them): all from the site", e);
        }
        File list = new File(folder, "files.txt");
        if (list.exists()) {
            try {
                Version downloaded = read(new FileInputStream(list));
                if (downloaded.time > site.version.time) site.version = downloaded;
                else new File(folder, "clean").createNewFile(); // a newer APK: nothing downloaded is used
            } catch (IOException | RuntimeException e) {
                Log.w(TAG, "the update can't be read: the APK's own files", e);
            }
        }
        Log.i(TAG, "version " + site.version.time + ", " + site.version.hashes.size() + " files");
        return site;
    }

    /** Delete the version before's files, once: `clean` is there after an update. Else they may be a download that was cut off */
    private void clean(Loaded site) {
        if (!new File(folder, "clean").exists()) return;
        File[] files = folder.listFiles();
        if (files == null) return;
        for (File file : files) {
            String name = file.getName();
            boolean used = site.version.sizes.containsKey(name) && !site.places.containsKey(name);
            if (!used && !name.equals("files.txt") && !name.equals("clean")) file.delete();
        }
        new File(folder, "clean").delete();
    }

    private static BufferedReader reader(InputStream in) {
        return new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8), 1 << 16);
    }

    private static Version read(InputStream in) throws IOException {
        Version version = new Version();
        try (BufferedReader lines = reader(in)) {
            String head = lines.readLine();
            if (head == null) throw new IOException("an empty list");
            version.time = Long.parseLong(head.split(" ")[0]);
            for (String line; (line = lines.readLine()) != null; ) {
                String[] parts = line.split(" ", 3);
                version.hashes.put(parts[2], parts[0]);
                version.sizes.put(parts[0], Long.parseLong(parts[1]));
                version.paths.put(parts[0], parts[2]);
            }
        }
        if (!version.hashes.containsKey("index.html")) throw new IOException("a list without index.html");
        return version;
    }

    // --- A later one ---

    /** Look for a later version on the site and download what changed, in the background */
    void update() {
        if (newer || !updating.compareAndSet(false, true)) return;
        new Thread(
            () -> {
                try {
                    download();
                } catch (Exception e) {
                    Log.i(TAG, "no update now: " + e); // offline, or a deploy halfway: at the next look, with the files it already has
                } finally {
                    updating.set(false);
                }
            },
            "site-update"
        ).start();
    }

    private void download() throws Exception {
        Loaded site = loading.get();
        clean(site);
        long latest;
        try (BufferedReader lines = reader(ask("android/version.txt?at=" + System.currentTimeMillis()))) {
            latest = Long.parseLong(lines.readLine().split(" ")[0]);
        }
        if (latest <= site.version.time) return;

        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("no folder " + folder);
        File list = File.createTempFile("list", ".part", folder);
        try {
            try (InputStream in = ask("android/files.txt?at=" + latest)) {
                save(in, list);
            }
            Version next = read(new FileInputStream(list));
            if (next.time != latest) throw new IOException("the site is being deployed");

            Set<String> missing = new HashSet<>();
            long bytes = 0;
            for (Map.Entry<String, Long> file : next.sizes.entrySet()) {
                if (site.places.containsKey(file.getKey()) || new File(folder, file.getKey()).exists()) continue;
                missing.add(file.getKey());
                bytes += file.getValue();
            }
            Log.i(TAG, String.format(Locale.ROOT, "version %d: %d files to download, %.1f MB", latest, missing.size(), bytes / 1e6));
            if (bytes > MOBILE_DATA_BYTES && context.getSystemService(ConnectivityManager.class).isActiveNetworkMetered()) {
                Log.i(TAG, "waiting for Wi-Fi");
                return;
            }
            downloadAll(missing, next);

            if (!new File(folder, "clean").exists() && !new File(folder, "clean").createNewFile()) throw new IOException("can't write");
            if (!list.renameTo(new File(folder, "files.txt"))) throw new IOException("can't write files.txt");
            newer = true;
            Log.i(TAG, "version " + latest + " is ready for the next start");
        } finally {
            list.delete(); // gone already when renamed
        }
    }

    private void downloadAll(Set<String> hashes, Version next) throws Exception {
        ExecutorService threads = Executors.newFixedThreadPool(DOWNLOADS);
        try {
            List<Future<?>> all = new ArrayList<>();
            for (String hash : hashes) {
                all.add(
                    threads.submit(() -> {
                        downloadFile(hash, next.paths.get(hash));
                        return null;
                    })
                );
            }
            for (Future<?> one : all) one.get();
        } finally {
            threads.shutdownNow();
        }
    }

    private void downloadFile(String hash, String path) throws IOException {
        File part = File.createTempFile("file", ".part", folder);
        try {
            // the hash in the address: past the caches, which may still have the file of the deploy before
            String found;
            try (InputStream in = ask(Uri.encode(path, "/") + "?v=" + hash.substring(0, 12))) {
                found = save(in, part);
            }
            if (!found.equals(hash)) throw new IOException(path + " isn't the listed one");
            if (!part.renameTo(new File(folder, hash))) throw new IOException("can't write " + path);
        } finally {
            part.delete();
        }
    }

    private static InputStream ask(String path) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(ADDRESS + path).openConnection();
        connection.setConnectTimeout(15_000);
        connection.setReadTimeout(30_000);
        connection.setUseCaches(false);
        int status = connection.getResponseCode();
        if (status != 200) {
            connection.disconnect();
            throw new FileNotFoundException(path + ": " + status);
        }
        return connection.getInputStream();
    }

    /** Write it to the file; its hash */
    private static String save(InputStream in, File file) throws IOException {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (InputStream content = new DigestInputStream(in, digest); OutputStream out = new FileOutputStream(file)) {
                byte[] buffer = new byte[1 << 16];
                for (int n; (n = content.read(buffer)) > 0; ) out.write(buffer, 0, n);
            }
            StringBuilder hex = new StringBuilder();
            for (byte b : digest.digest()) hex.append(String.format(Locale.ROOT, "%02x", b));
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
