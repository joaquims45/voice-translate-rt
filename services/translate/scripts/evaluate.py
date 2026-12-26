"""Translate a fixed set of phrases and check that technical terms survive.

The term check is automatic; the meaning has to be judged by reading the output.
"""

import argparse
import json
import urllib.request

# Each phrase lists the terms the translation must contain. Alternatives are
# separated by "|".
PHRASES = [
    ("Hola, me llamo Joaquín, soy desarrollador de software y vivo en Argentina.",
     ["Joaquín|Joaquin", "software developer", "Argentina"]),
    ("Tengo cinco años de experiencia trabajando con Python y Node.js.",
     ["five years", "Python", "Node.js"]),
    ("En el backend usamos Node.js con una cola de mensajes, y hacemos el deploy con Docker.",
     ["backend", "Node.js", "message queue|queue", "deploy", "Docker"]),
    ("El mayor desafío fue encontrar un memory leak en producción sin cortar el servicio.",
     ["challenge", "memory leak", "production"]),
    ("Che, si vos querés, mañana revisamos el pull request y lo mergeamos.",
     ["tomorrow", "pull request", "merge"]),
    ("El endpoint devuelve un error 500 cuando el token está vencido.",
     ["endpoint", "500", "token", "expired|expires"]),
    ("Hicimos un rollback porque el release rompió el login.",
     ["rollback|rolled back", "release", "login"]),
    ("Me gustaría sumarme al equipo porque me interesa el producto.",
     ["join", "team", "product"]),
    ("Laburo de forma remota, pero puedo viajar un par de veces por año.",
     ["work", "remote", "travel"]),
    ("Perdón, no te escuché bien. ¿Me podés repetir la pregunta?",
     ["hear", "repeat", "question"]),
]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    args = parser.parse_args()

    found = total = 0
    elapsed = 0.0
    for text, terms in PHRASES:
        request = urllib.request.Request(
            f"{args.url}/v1/translate",
            data=json.dumps({"text": text}).encode(),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(request, timeout=60) as response:
            result = json.load(response)
        lowered = result["text"].lower()
        missing = [
            t for t in terms if not any(a.lower() in lowered for a in t.split("|"))
        ]
        found += len(terms) - len(missing)
        total += len(terms)
        elapsed += result["processing_seconds"]
        print(f"ES {text}\nEN {result['text']}")
        if missing:
            print(f"   missing: {', '.join(missing)}")
        print()
    print(f"Terms kept: {found}/{total} | {elapsed / len(PHRASES):.2f}s per phrase")


if __name__ == "__main__":
    main()
