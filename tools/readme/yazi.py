#!/usr/bin/env python3
"""README görsellerinin yazı tipi işleri (uret.mjs çağırır).

  python3 yazi.py olcu      stdin: {"aile": ["dosya.woff2", ...]}
                            stdout: {"aile": {"harf": genişlik (em)}}
  python3 yazi.py indirge   stdin: [{"file": "x.woff2", "text": "harfler"}, ...]
                            stdout: aynı sırada {"b64", "kodlar"} ya da null

Görseller GitHub'da <img> olarak gösterilir; dış yazı tipi yükleyemez. Her SVG
yalnızca kendi harflerine indirgenmiş woff2'yi @font-face içinde taşır. Çıktı
belirleyicidir (zaman damgası yazılmaz): aynı girdi aynı baytı üretir.

Gereken: pip install fonttools brotli
"""

import base64
import io
import json
import sys

from fontTools import subset
from fontTools.ttLib import TTFont


def olcu(aileler):
    cikti = {}
    for aile, dosyalar in aileler.items():
        gen = {}
        for d in dosyalar:
            f = TTFont(d)
            upm = f["head"].unitsPerEm
            hmtx = f["hmtx"]
            for kod, glif in f.getBestCmap().items():
                gen.setdefault(chr(kod), round(hmtx[glif][0] / upm, 4))
        cikti[aile] = gen
    return cikti


def indirge(dosya, metin, onbellek):
    anahtar = (dosya, metin)
    if anahtar in onbellek:
        return onbellek[anahtar]
    font = TTFont(dosya, recalcTimestamp=False)
    cmap = font.getBestCmap()
    kodlar = sorted({ord(c) for c in metin if ord(c) in cmap})
    if not kodlar:
        onbellek[anahtar] = None
        return None
    secenek = subset.Options()
    secenek.flavor = "woff2"
    secenek.layout_features = ["*"]
    secenek.hinting = False
    secenek.desubroutinize = True
    secenek.name_IDs = [0, 1, 2, 3, 4, 5, 6]
    secenek.recalc_timestamp = False
    alt = subset.Subsetter(secenek)
    alt.populate(unicodes=kodlar)
    alt.subset(font)
    tampon = io.BytesIO()
    font.flavor = "woff2"
    font.save(tampon)
    sonuc = {"b64": base64.b64encode(tampon.getvalue()).decode("ascii"), "kodlar": kodlar}
    onbellek[anahtar] = sonuc
    return sonuc


def main():
    girdi = json.load(sys.stdin)
    if sys.argv[1:] == ["olcu"]:
        json.dump(olcu(girdi), sys.stdout, ensure_ascii=False)
    elif sys.argv[1:] == ["indirge"]:
        onbellek = {}
        json.dump([indirge(i["file"], i["text"], onbellek) for i in girdi], sys.stdout)
    else:
        sys.exit("kullanım: yazi.py olcu|indirge")


if __name__ == "__main__":
    main()
