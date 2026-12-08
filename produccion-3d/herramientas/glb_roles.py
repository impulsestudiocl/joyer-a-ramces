"""Marca los materiales de un GLB con el rol que usa el visor de Ramce's (assets/js/visor3d.js).

El visor lee `material.extras.role`:
  - "metal": sube el reflejo del entorno y asegura metalness alto.
  - "gem":   sustituye el material por uno propio de transmisión.
  - sin rol: conserva el material PBR del GLB tal cual (transmisión, IOR y volumen KHR).

Uso:  python glb_roles.py archivo.glb [archivo2.glb ...]
Regla: materiales con metallicFactor >= 0.5 -> "metal"; el resto se deja sin rol
(las gemas conservan su KHR_materials_transmission / volume / ior exportados desde Blender).
Las propiedades `web_*` del material maestro (tono de la gema ajustado para three.js, que el
exportador aplica temporalmente) se eliminan del GLB.
Solo reescribe el bloque JSON del GLB; el bloque binario no cambia.
"""
import json
import struct
import sys


def pad(data: bytes, byte: bytes) -> bytes:
    return data + byte * ((4 - len(data) % 4) % 4)


def process(path: str) -> None:
    raw = open(path, "rb").read()
    magic, version, _ = struct.unpack("<4sII", raw[:12])
    if magic != b"glTF" or version != 2:
        raise SystemExit(f"{path}: no es un GLB 2.0")
    json_len, json_type = struct.unpack("<I4s", raw[12:20])
    assert json_type == b"JSON"
    doc = json.loads(raw[20:20 + json_len])
    rest = raw[20 + json_len:]
    changed = []
    for mat in doc.get("materials", []):
        pbr = mat.get("pbrMetallicRoughness", {})
        metallic = pbr.get("metallicFactor", 1.0)
        extras = mat.setdefault("extras", {})
        # propiedades de trabajo del maestro (p. ej. web_volumen_color) no viajan al sitio
        for k in [k for k in extras if k.startswith("web_")]:
            extras.pop(k)
        if metallic >= 0.5:
            extras["role"] = "metal"
        else:
            extras.pop("role", None)
        if not extras:
            mat.pop("extras")
        changed.append((mat.get("name"), mat.get("extras")))
    body = pad(json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode("utf-8"), b" ")
    out = struct.pack("<I4s", len(body), b"JSON") + body + rest
    header = struct.pack("<4sII", b"glTF", 2, 12 + len(out))
    open(path, "wb").write(header + out)
    print(path, changed)


if __name__ == "__main__":
    for p in sys.argv[1:]:
        process(p)
