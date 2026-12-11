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
