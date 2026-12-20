# Cartography: z-index

## Drawing order

- The drawing order influences the readability of the map: features on top must not hide the features in the
  layers below in an unwanted manner, and must not prevent the reading and understanding of the layers beneath
  (Panchaud et al. 2015).
- The order can be decided by analyzing the layers pair-wise and determining whether the order of each pair should
  be reversed or not (Panchaud et al. 2015).
- The first parameter is the geometry type. As a general rule of thumb, with exceptions allowed: raster and polygon
  layers are drawn first, then line layers, then point layers, to avoid overlapping features hiding the others
  (Panchaud et al. 2015). Esri: it is common to have the point layers on top, line layers in the middle and polygon
  layers on the bottom, but the drawing order depends on the purpose of the map.
- A finer order, mostly within layers of the same geometry type, and the exceptions to the general rule, are decided
  by the layer's theme (its semantic content) (Panchaud et al. 2015).
- Within one layer, smaller features can be drawn on top of larger ones, so the large ones don't cover the small
  ones (Esri).
- The basemap is at the bottom. Basemap reference layers, typically labels and boundaries, are drawn on top of the
  other map layers (Esri).
- With 3D terrain, layers draped over the terrain (fill, line, background, hillshade, raster) are rendered below
  symbols, whatever their place in the order (Mapbox).

## Figure and ground

- The figure-ground principle (a Gestalt principle), also called contrast, visual hierarchy or levels of visual
  prominence, lets the reader tell the information in the foreground (figure) from the information that supports
  it in the background (ground) (Panchaud et al. 2015).
- Each layer is assigned to the foreground, the middle ground or the background, from: the main topic of the map,
  its main layers, the layers' themes, their geometry types, their priority, and the number of layers in each
  ground (Panchaud et al. 2015).
- Main layers, and layers whose theme is the map's topic, are excluded from the background and assigned to the
  foreground. Polygon layers, layers of low priority, and layers whose theme isn't the map's topic, go to the
  background. The others stay in the middle ground (Panchaud et al. 2015).
- To support the hierarchy, adjust colour (hue, lightness, chroma), line thickness, luminance and the position in
  the stack. Points and lines in the role of figure can be darker than the information around them. For areas,
  dark and light are not a sure way to indicate figure or ground (MacEachren and Mistrick 1992). As a general rule,
  large brightness differences are good practice, as is playing between thick and thin lines (Panchaud et al.
  2015).

## Overrides

- Users may override the suggested order, but the system should warn when a choice violates a cartographic
  principle (Panchaud et al. 2015).

## Sources

- Panchaud, Iosifescu Enescu, Hurni (ETH Zurich, Institute of Cartography and Geoinformation), *Sharing
  Cartographic Knowledge with the Crowd: on the Complexity of Cartographic Rules*, ICC 2015:
  https://icaci.org/files/documents/ICC_proceedings/ICC2015/papers/11/fullpaper/T11-551_1428593896.pdf.
- Esri documentation on drawing order: https://desktop.arcgis.com/en/arcmap/latest/map/working-with-layers/changing-a-layer-s-drawing-order.htm,
  https://www.esri.com/arcgis-blog/products/arcgis-online/mapping/all-about-arcgis-online-layers,
  https://doc.esri.com/en/arcgis-pro/3.7/help/mapping/layer-properties/set-the-feature-drawing-order.html.
- Mapbox, *Inconsistent layer rendering order*: https://docs.mapbox.com/help/troubleshooting/layer-rendering-order.
