"""Construye data/catalogo.json y el registro de importación a partir del export oficial.

Uso: python3 -I build_catalog.py <official-raw.txt> <carpeta-sitio> [AAAA-MM-DD]
Solo usa información presente en la ficha oficial. Las correcciones de escritura del nombre
visible se registran; la descripción original se conserva textual en `fuente.descripcionOriginal`.
"""
import csv, json, re, sys, unicodedata, hashlib
from pathlib import Path

RAW, SITE = Path(sys.argv[1]), Path(sys.argv[2])
FETCHED = sys.argv[3] if len(sys.argv) > 3 else "2026-12-06"  # fecha de la descarga (AAAA-MM-DD)
BASE_UP = "https://joyeriaramces.cl/wp-content/uploads/"
BASE_PROD = "https://joyeriaramces.cl/producto/"

CAT = {71: "Anillos", 73: "Anillos", 78: "Anillos", 79: "Aros", 83: "Aros", 76: "Colgantes", 85: "Colgantes",
       84: "Piochas", 77: "Pulseras", 82: "Pulseras", 74: "Cadenas", 81: "Cadenas", 75: "Conjuntos",
       80: "Conjuntos", 70: "Relojes"}
SUB = {75: "Cadena con colgante", 80: "Cadena con colgante"}

# Correcciones de escritura en el NOMBRE visible (la ficha original se conserva sin cambios)
FIX = [(r"\bCircon(es)?\b", lambda m: "circón" if not m.group(1) else "circones"), (r"\bcircon\b", "circón"),
       (r"\bOnix\b", "ónix"), (r"\bonix\b", "ónix"), (r"\bFatima\b", "Fátima"), (r"\bArbol\b", "Árbol"),
       (r"\bTrebol\b", "Trébol"), (r"\bCorazon\b", "Corazón"), (r"\bBlamco\b", "blanco"), (r"\bPusera\b", "Pulsera"),
       (r"\bUniswx\b", "unisex"), (r"\bMasizo\b", "macizo"), (r"\bfon Rubí\b", "con rubí"), (r"\binscrutacion\b", "incrustación"),
       (r"\bincrustacion\b", "incrustación"), (r"\bGroumet\b", "Groumet"), (r"\bPincha\b", "Piocha"), (r"\bBombe\b", "bombé"),
       (r"\bDali\b", "Dalí"), (r"\bBarbara\b", "Bárbara"), (r"\bTimon\b", "timón"), (r"\bRolon\b", "rolón"),
       (r"\bChaton\b", "chatón"), (r"\bMosqueton\b", "mosquetón"), (r"\bCrisopacia\b", "crisoprasa"),
       (r"\bAgua Marina\b", "aguamarina"), (r"\bTornazul\b", "tornasol"), (r"\bbebe\b", "bebé"), (r"\bBebe\b", "Bebé"),
       (r"\bPinguino\b", "pingüino"), (r"\bal rededor\b", "alrededor"), (r"\bValier\b", "Valier"), (r"\bFacetado\b", "facetado"),
       (r"\bFacetada\b", "facetada"), (r"\bFacetados\b", "facetados"), (r"\bFacetadas\b", "facetadas")]
LOWER = {"Con", "En", "De", "Del", "Y", "Forma", "Modelo", "Plata", "Envejecida", "Oro", "Amarillo", "Rubí", "Zafiro",
         "Amatista", "Esmeraldina", "Marquesitas", "Topacio", "Brillantes", "Perla", "Cultivada", "Gancho", "Vástago",
         "Abridor", "Abridores", "Solitario", "Central", "Cintillo", "Sello", "Juvenil", "Flor", "Lazo", "Rombo", "Rodio",
         "Corona", "Corazón", "Gota", "Doble", "Correa", "Fondo", "Dorada", "Dorado", "Plateada", "Plateado", "Negro",
         "Blanco", "Azul", "Cuadrado", "Caballero", "Dama", "Calculadora", "Cobriza", "Placa", "Rectangular", "Cadena",
         "Colgante", "Colgantes", "Limada", "Veneciana", "Espiga", "Inflado", "Inflada", "Lisa",
         "Tubo", "Bolita", "Bolitas", "Circones", "Incrustaciones", "Cristal", "Granate", "Roseta", "Niños", "Niña", "Niño",
         "Punto", "Luz", "Media", "Luna", "Herradura", "Estrella", "Círculo", "Círculos", "Infinito", "Margaritas",
         "Colores", "Militar", "Gris", "Mano", "Cruz", "Pistilo", "Barra", "Denario", "Delfín", "Onda", "Fijo",
         "Riel", "Engastado", "Calado", "Sin", "Fin", "Grifa", "Lady", "Broche", "Tejido", "Chino", "Espuma",
         "Tricolor", "Jaula", "Cartera", "Bote", "Entorchados", "Filigrama", "Madre",
         "Hija", "Trébol", "Huella", "Perrito", "Avión", "Oso", "Tortuga", "Guitarra", "Hilo", "Tuerca", "Tope", "Visa",
         "Gratis", "Tu", "Yo", "Italiano", "Laterales", "Lateral", "Lados", "Ochentero", "Estilo", "Unisex", "Romanos",
         "Números", "Esfera", "Cuero", "Café", "Rojiza", "Rosado", "Blanco,", "Animalito", "Gateando", "Gatitos",
         "Familia", "Zapatilla", "Birrete", "Elefante", "Mariposa", "Serpiente", "Pentagrama", "Envuelto", "Nudo",
         "Bruja", "Brujas", "Contra", "Argolla", "Perfil", "Macizo", "Prendedor", "Santo", "Piedras", "Petate",
         "Ancla", "Cigüeña", "Hojas", "Facetadas", "Runa", "Vibras", "Positivas", "Pareja", "Payaso", "Cuello", "Disco",
         "Fotograbado", "Grabado", "Borde", "Tronco", "Miel", "Hechura", "Especial", "Escapulario", "Fantasma", "Verde",
         "Alargue", "Fabricada", "Mano.", "Anti", "Estrés", "Marinera", "Americana", "Gato", "Gatito", "Gatita", "Asombro",
         "Hoja", "Abierto", "Corrida", "Cuerpo", "Rosa", "Ovalado", "Rectangular.", "Diseño", "Sol", "Dragón",
         "Colgante,", "Tentagrama", "Facetado", "Facetada", "Intercalado", "Incluye", "Grabado)"}
PROPER = {"Árbol", "Virgen", "San", "Santo", "Santa", "Cristo", "Divino", "Espíritu", "Sagrado", "Estrella", "Cara", "Mano", "Cruz", "Birrete"}


def clean_name_text(s):
    s = s.strip().strip(".").strip()
    s = re.sub(r"\(\s*incluye grabado\s*\)", "", s, flags=re.I)
    s = re.sub(r"\.\s+(\w)", lambda m: ", " + m.group(1).lower(), s)
    s = s.replace(" ,", ",").strip(" .")
    s = re.sub(r"\(\s*", "(", s)
    s = re.sub(r"\s*\)", ")", s)
    for pat, rep in FIX:
        s = re.sub(pat, rep, s)
    words = s.split()
    out = []
    for i, w in enumerate(words):
        if i > 0 and w in LOWER:
            w = w.lower()
        out.append(w)
    s = " ".join(out)
    s = s[0].upper() + s[1:]
    return re.sub(r"\s+", " ", s)


def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s.lower()).strip("-")
    return re.sub(r"-{2,}", "-", s)


def parse_imgs(field):
    imgs = []
    for tok in field.split():
        m = re.match(r"^(\d\d)(\d\d)/(.+)$", tok)
        yy, mm, rest = m.groups()
        h400, h800 = 711, 1422
        mm2 = re.match(r"^(.+):(\d+):(\d+)$", rest)
        if mm2:
            stem, h400, h800 = mm2.group(1), int(mm2.group(2)), int(mm2.group(3))
        else:
            mb = re.match(r"^(\d+)(b|\[(\d+):(\d+)\])?$", rest)
            stem = "1000" + mb.group(1)
            if mb.group(2) == "b":
                h400, h800 = 533, 1067
            elif mb.group(3):
                h400, h800 = int(mb.group(3)), int(mb.group(4))
        base = f"{BASE_UP}20{yy}/{mm}/{stem}"
        imgs.append({"r": f"20{yy}/{mm}/{stem}", "h": [h400, h800]})
    return imgs


STONES = [("circón", r"circ[oó]n|circones"), ("amatista", r"amatista"), ("zafiro", r"zafiro"), ("rubí", r"rub[ií]"),
          ("ónix", r"[oó]nix"), ("perla cultivada", r"perla"), ("esmeraldina", r"esmeraldina"), ("topacio", r"topacio"),
          ("aguamarina", r"agua ?marina"), ("crisoprasa", r"crisopacia|crisoprasa"), ("granate", r"granate"),
          ("marquesitas", r"marquesita"), ("brillantes", r"brillante"), ("cristal", r"cristal"),
          ("cristales Swarovski", r"swarovski"), ("rosa de Francia", r"rosa de francia")]
STYLE_RULES = [
    ("religioso", r"cristo|virgen|san |santo|santa |cruz|escapulario|esp[ií]ritu santo|divino ni[ñn]o|sagrado coraz|guadalupe|caravaca|benito|expedito"),
    ("infantil", r"beb[eé]|ni[ñn]a\b|ni[ñn]o\b|ni[ñn]os|gateando|placa con ni"),
    ("animales", r"gat[oi]|perrito|delf[ií]n|elefante|mariposa|oso|tortuga|cig[üu]e[ñn]a|drag[oó]n|serpiente|animalito"),
    ("romántico", r"coraz[oó]n|tu y yo|infinito|flor|roseta|margarita|lazo"),
    ("clásico", r"solitario|cintillo|sello|lady|chevalier|chat[oó]n|punto de luz|perla|veneciana|limada|groumet|cartier"),
    ("juvenil", r"juvenil|anti ?estr[eé]s|guitarra|avi[oó]n|zapatilla|ochentero|runa"),
    ("símbolos", r"mano de f[aá]tima|estrella de david|pentagrama|nudo de bruja|[aá]rbol de la vida|herradura|tr[eé]bol|ancla|runa|luna|sol\b"),
    ("tradición chilena", r"mapuche|araucano|cueca"),
    ("personalizable", r"grabado|fotograbado|hechura"),
]


def field(desc, key):
    m = re.search(key + r"\s*[:.]?\s*([^|]+)", desc, re.I)
    return m.group(1).strip().rstrip(".") if m else None


def build():
    lines = [l for l in RAW.read_text(encoding="utf-8").splitlines() if l and not l.startswith("#")]
    rows = []
    for l in lines:
        wid, slug, short, cats, desc, imgs = (l.split("§") + [""] * 6)[:6]
        desc = desc.replace("|P925", " | Calidad: Plata Italiana 925").replace("&#215;", "×")
        rows.append(dict(wid=int(wid), slug=slug, short=short, cats=[int(c) for c in cats.split(",") if c], desc=desc.strip(), imgs=imgs))
    rows.sort(key=lambda r: r["wid"])  # la ficha más antigua queda como canónica
    products, log, dups = [], [], {}
    seen = {}
    for r in rows:
        notes = []
        if r["slug"] == "producto-de-prueba":
            log.append(dict(r, estado="excluido", motivo="Ficha de prueba de la tienda (sin fotos ni datos comerciales)", id="", nombre="Producto de Prueba"))
            continue
        segs = [s.strip() for s in r["desc"].split("|") if s.strip()]
        cat = next((CAT[c] for c in r["cats"] if c in CAT), None)
        if cat is None:
            cat = "Relojes" if r["slug"].startswith("reloj") else "Conjuntos"
            notes.append("Categoría deducida del nombre de la ficha: la ficha oficial no tiene categoría asignada")
        if r["slug"] == "cruz":
            cat = "Colgantes"
        sub = next((SUB[c] for c in r["cats"] if c in SUB), None)
        low = r["desc"].lower()
        metal = "oro" if 68 in r["cats"] else "plata" if 69 in r["cats"] else None
        if metal is None and cat != "Relojes":
            if re.search(r"18k|750|oro", low):
                metal = "oro"
                notes.append("Metal deducido de la descripción (sin categoría Oro/Plata en la ficha)")
        # material / ley
        material = None
        if metal == "oro":
            if re.search(r"\b8k\b", low) and not re.search(r"18k", low):
                material = "Oro (quilataje a confirmar)"
                notes.append("La ficha indica «8k»: posible error de tipeo; confirmar quilataje con la joyería")
            elif re.search(r"18 ?k|750", low):
                material = "Oro 18k" + (" (ley 750)" if "750" in low else "")
                if "italiano" in low:
                    material += " · oro italiano"
            elif "italiano" in low:
                material = "Oro italiano (quilataje no indicado)"
            else:
                material = "Oro (quilataje no indicado)"
            if "tricolor" in low or "blanco, amarillo y rosado" in low:
                material += " · tricolor"
            if "oro blanco" in low and "tricolor" not in low:
                material += " · con oro blanco"
        elif metal == "plata":
            if "980" in low:
                material = "Plata 980" + (" (chilena)" if "chilena" in low or "nacional" in low else "")
            elif "925" in low:
                material = "Plata 925" + (" (italiana)" if "italiana" in low else "")
            elif "924" in low:
                material = "Plata (ley a confirmar)"
                notes.append("La ficha indica «Plata 924»: posible error de tipeo; confirmar ley con la joyería")
            else:
                material = "Plata (ley no indicada)"
            if "rodio" in low:
                material += " · baño de rodio"
            if "envejecida" in low:
                material += " · acabado envejecido"
        brand = field(r["desc"], "Modelo") if cat == "Relojes" else None
        # nombre visible
        first = segs[0] if segs else r["short"]
        if first.lower().startswith("hechura especial") and len(segs) > 1:
            first = segs[1]
            notes.append("La ficha la identifica como «Hechura especial»")
        name = clean_name_text(first)
        prefix = {"Colgantes": "Colgante", "Piochas": "Piocha", "Pulseras": "Pulsera", "Aros": "Aros", "Anillos": "Anillo", "Cadenas": "Cadena", "Relojes": "Reloj"}.get(cat)
        if prefix and not name.lower().startswith(prefix.lower()) and not name.lower().startswith(("cadena", "pincha", "piocha", "prendedor", "anillo", "aros", "pulsera", "reloj")):
            fw = name.split()[0]
            name = f"{prefix} {name if fw in PROPER else name[0].lower() + name[1:]}"
        if cat == "Relojes" and brand:
            name = f"{name} · {brand}"
        if r["slug"] == "anillo-23":
            pass
        # medidas
        peso = field(r["desc"], "Peso") or field(r["desc"], "apeso")
        if peso:
            peso = re.sub(r"\s*gr?\.?$", " g", peso.replace("r", "") if peso.endswith("r") and not peso.endswith("gr") else peso).replace(" gr", " g").replace("gr", " g").replace("  ", " ").strip()
            if peso.endswith("4,5"):
                peso = "4,5 g"
        if peso:
            peso = peso.replace(".", ",")
        largo = field(r["desc"], "Largo")
        if largo:
            largo = re.sub(r"\s*cm\.?$", " cm", largo.strip().rstrip(".")).replace(".", ",")
        medida = field(r["desc"], "Medida") or field(r["desc"], "Medidq")
        if medida:
            medida = re.sub(r"N\s*°\s*", "N° ", medida).strip()
        stones = [n for n, pat in STONES if re.search(pat, low)]
        if "no son naturales" in low:
            notes.append("La ficha aclara que las piedras no son naturales")
        styles = [n for n, pat in STYLE_RULES if re.search(pat, low)]
        imgs = parse_imgs(r["imgs"]) if r["imgs"] else []
        key = (r["desc"], r["imgs"])
        uid = f"{slugify(name)[:60].rstrip('-')}-{r['wid']}"
        rec = {
            "id": uid, "codigo": f"RC-{r['wid']}", "nombre": name, "categoria": cat, "subcategoria": sub,
            "metal": metal, "material": material, "piedras": stones, "estilos": styles,
            "medidas": {k: v for k, v in (("peso", peso), ("largo", largo), ("talla", medida)) if v},
            "marca": brand, "descripcion": segs, "precio": None, "precioTexto": "Consultar precio",
            "disponibilidad": "consultar", "destacado": False, "visible": True, "imagenes": imgs, "imagenesLocales": [],
            "modelo3d": None, "notas": notes,
            "fuente": {"url": f"{BASE_PROD}{r['slug']}/", "slug": r["slug"], "wpId": r["wid"], "fecha": FETCHED,
                       "metodo": "WooCommerce Store API pública", "descripcionOriginal": r["desc"]},
        }
        if key in seen and r["imgs"]:
            orig = seen[key]
            dups.setdefault(orig["id"], []).append(rec)
            orig["fuente"].setdefault("fichasEquivalentes", []).append({"url": rec["fuente"]["url"], "wpId": r["wid"]})
            log.append(dict(r, estado="fusionado", motivo=f"Misma descripción y mismas fotografías que {orig['fuente']['slug']}", id=orig["id"], nombre=name))
            continue
        seen[key] = rec
        products.append(rec)
        log.append(dict(r, estado="importado", motivo="; ".join(notes), id=uid, nombre=name))
    for p in products:
        if p["id"] in [k for k in dups]:
            n = len(dups[p["id"]]) + 1
            p["notas"].append(f"La tienda publica {n} fichas idénticas de esta pieza; se muestra una sola vez")
    products.sort(key=lambda p: -p["fuente"]["wpId"])
    log.sort(key=lambda r: -r["wid"])
    return products, log


LOCAL = {  # imágenes locales del proyecto anterior → slug oficial
    "anillo-31": [("img/oficial-recortado/anillo-31.webp", "recorte")], "anillo-38": [("img/oficial-recortado/anillo-38.webp", "recorte")],
    "aros-24": [("img/oficial-recortado/aros-24.webp", "recorte")], "aros-25": [("img/oficial-recortado/aros-25.webp", "recorte")],
    "colgante-61": [("img/oficial-recortado/colgante-61.webp", "recorte")], "colgante-62": [("img/oficial-recortado/colgante-62.webp", "recorte")],
    "colgante-63": [("img/oficial-recortado/colgante-63.webp", "recorte")], "colgante-64": [("img/oficial-recortado/colgante-64.webp", "recorte")],
    "colgante-65": [("img/oficial-recortado/colgante-65.webp", "recorte")], "colgante-66": [("img/oficial-recortado/colgante-66.webp", "recorte")],
    "colgante-67": [("img/oficial-recortado/colgante-67.webp", "recorte"), ("img/retocado/colgante-virgen-nina.webp", "retoque")],
    "pulsera-16": [("img/oficial-recortado/pulsera-16.webp", "recorte")], "pulsera-7": [("img/oficial-recortado/pulsera-7.webp", "recorte")],
    "pulsera-8": [("img/oficial-recortado/pulsera-8.webp", "recorte")],
    "anillo-9": [("img/retocado/anillo-flor-oro.webp", "retoque")], "anillo-36": [("img/retocado/anillo-floral-circones.webp", "retoque")],
    "anillo-34": [("img/retocado/anillo-media-bolita.webp", "retoque")], "anillo-5": [("img/retocado/anillo-relieve-cristo.webp", "retoque")],
    "anillo-37": [("img/retocado/anillo-rombo-floral.webp", "retoque")], "anillo-35": [("img/retocado/anillo-solitario-circon.webp", "retoque")],
    "anillo-10": [("img/retocado/cintillo-cinco-rubies.webp", "retoque")], "colgante-68": [("img/retocado/colgante-cara-cristo.webp", "retoque")],
    "colgante-69": [("img/retocado/colgante-san-expedito.webp", "retoque")], "pulsera": [("img/retocado/pulsera-turbillon.webp", "retoque")],
    "anillo-6": [("img/render3d/anillo-6.webp", "render")], "anillo-7": [("img/render3d/anillo-7.webp", "render")],
    "anillo-8": [("img/render3d/anillo-8.webp", "render")], "anillo-32": [("img/render3d/anillo-32.webp", "render")],
}
LABEL = {"recorte": "Fotografía oficial recortada (sin alterar la pieza)",
         "retoque": "Imagen retocada digitalmente · ilustrativa, puede diferir de la pieza real",
         "render": "Render 3D aproximado · no es una fotografía"}
MODELS = {"anillo-6": ("anillo-6", "01"), "anillo-7": ("anillo-7", "02"), "anillo-8": ("anillo-8", "03"),
          "anillo-32": ("anillo-32", "04"), "anillo-36": ("anillo-36", None), "aros-25": ("aros-25", None), "colgante-63": ("colgante-63", None)}
FEATURED = ["anillo-7", "anillo-36", "aros", "colgante-63", "pulsera-7", "anillo-6", "conjunto-6", "aros-25", "anillo-32", "colgante-69", "anillos-12", "pulsera-8"]


def main():
    products, log = build()
    by_slug = {p["fuente"]["slug"]: p for p in products}
    for slug, items in LOCAL.items():
        p = by_slug.get(slug)
        if not p:
            continue
        for path, kind in items:
            p["imagenesLocales"].append({"src": "assets/" + path, "tipo": kind, "etiqueta": LABEL[kind]})
    for slug, (name, sprite) in MODELS.items():
        p = by_slug.get(slug)
        if not p:
            print(f"AVISO: la ficha {slug} (con modelo 3D) ya no está en la tienda; el modelo no se publica.")
            continue
        p["modelo3d"] = {"activo": True, "glb": f"assets/3d/{name}.glb", "glbLigero": f"assets/3d/{name}-lite.glb",
                         "sprite360": f"assets/img/360/{name}.webp" if sprite else None,
                         "aviso": "Representación 3D aproximada reconstruida a partir de fotografías. No reemplaza la pieza real: medidas, color y acabado pueden variar."}
    for i, slug in enumerate(FEATURED):
        if slug in by_slug:
            by_slug[slug]["destacado"] = True
    # orden por defecto: destacados, con 3D, luego orden oficial (más recientes primero)
    meta = {"generado": FETCHED, "fuente": "https://joyeriaramces.cl/tienda/ (WooCommerce Store API pública)",
            "totalFichasOficiales": len(log), "totalPublicadas": len(products),
            "nota": "Precios no publicados en la tienda oficial: todas las piezas se muestran como «Consultar precio».",
            "categorias": sorted({p['categoria'] for p in products}),
            "imagenesBase": BASE_UP, "imagenesFormato": "{base}{r}-400x{h0}.jpg | {base}{r}-800x{h1}.jpg | {base}{r}-scaled.jpg"}
    (SITE / "data").mkdir(parents=True, exist_ok=True)
    out = {"meta": meta, "productos": products}
    (SITE / "data" / "catalogo.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    with open(SITE / "docs" / "registro-importacion.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["estado", "id_sitio", "codigo", "nombre_visible", "categoria_oficial_ids", "wp_id", "url_oficial", "n_fotos", "motivo_u_observaciones", "descripcion_original", "fecha"])
        for r in log:
            w.writerow([r["estado"], r["id"], f"RC-{r['wid']}", r["nombre"], ",".join(map(str, r["cats"])), r["wid"], f"{BASE_PROD}{r['slug']}/", len(r["imgs"].split()), r["motivo"], r["desc"], FETCHED])
    from collections import Counter
    print(json.dumps(meta, ensure_ascii=False))
    print(Counter(p["categoria"] for p in products), Counter(p["metal"] for p in products))
    print(Counter(r["estado"] for r in log))


if __name__ == "__main__":
    main()
