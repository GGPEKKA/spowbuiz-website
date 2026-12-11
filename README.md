# Lokale Vorschau

Die Website über einen lokalen HTTP-Server öffnen, zum Beispiel mit
`python -m http.server 8000`. Beim direkten Öffnen der HTML-Datei kann der
Browser das 3D-Modell nicht laden.

## 3D-Laptop bearbeiten

Die Bildschirmwerbung und Animation stehen in [laptop-3d.js](laptop-3d.js).
Nach Änderungen das Browser-Skript neu erzeugen:

```powershell
npm.cmd install
npm.cmd run build:laptop
```

Das erzeugte Skript und das Modell liegen im Ordner [assets](assets).

## 3D-Modell

`assets/macbook-pro-opt.glb` ist mit gltf-transform komprimiert (Meshopt-Geometrie,
WebP-Texturen, 1,2 MB statt 10,8 MB). Das Original liegt in der Git-Historie.
Bei einem neuen Modell erneut komprimieren; die Knotennamen für Bildschirm und
Deckel in `laptop-3d.js` müssen erhalten bleiben:

```powershell
npx @gltf-transform/cli optimize modell.glb assets/macbook-pro-opt.glb --compress meshopt --texture-compress webp --join false --flatten false --instance false --simplify false
```

