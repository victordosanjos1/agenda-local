"""Deixa uma foto de perfil com cara profissional para a página de venda.

Uso:
    python scripts/foto-perfil.py <foto-original> [saida.jpg] [--fundo areia|verde|branco] [--tamanho 800]

O que faz:
1. Acha a pessoa (tudo que não é o fundo claro ligado às bordas).
2. Recorta um quadrado do peito para cima, com o rosto no terço de cima.
3. Troca o fundo por um fundo de estúdio na cor da página (radial suave).
4. Ajusta contraste, tom levemente quente e nitidez, e salva em JPG.

Funciona melhor com foto de fundo liso e claro. Quanto maior a foto original, melhor o resultado:
o script aumenta a imagem se ela for menor que o tamanho pedido, e isso não cria detalhe novo.
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

FUNDOS = {
    'areia': ((246, 236, 220), (226, 209, 186)),   # centro, borda
    'verde': ((62, 112, 100), (31, 64, 58)),
    'branco': ((252, 250, 247), (232, 226, 219)),
}


def mascara_fundo(img: Image.Image, tolerancia: int) -> Image.Image:
    """Branco = fundo. Só conta como fundo o claro que encosta nas bordas, para não apagar roupa branca."""
    marcador = (255, 0, 255)
    copia = img.copy()
    w, h = copia.size
    pontos = [(x, 0) for x in range(0, w, 8)] + [(x, h - 1) for x in range(0, w, 8)]
    pontos += [(0, y) for y in range(0, h, 8)] + [(w - 1, y) for y in range(0, h, 8)]
    for p in pontos:
        r, g, b = copia.getpixel(p)
        if min(r, g, b) > 215 and copia.getpixel(p) != marcador:
            ImageDraw.floodfill(copia, p, marcador, thresh=tolerancia)
    diff = ImageChops.difference(copia, Image.new('RGB', copia.size, marcador)).convert('L')
    return diff.point(lambda v: 255 if v == 0 else 0)


def fundo_estudio(tamanho: int, cores) -> Image.Image:
    centro, borda = cores
    grad = Image.radial_gradient('L').resize((tamanho, tamanho))  # 0 no centro, 255 na borda
    grad = grad.point(lambda v: min(255, int(v * 1.15)))
    return Image.composite(Image.new('RGB', (tamanho, tamanho), borda), Image.new('RGB', (tamanho, tamanho), centro), grad)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('entrada')
    ap.add_argument('saida', nargs='?', default='public/fotos/victor.jpg')
    ap.add_argument('--fundo', choices=FUNDOS, default='areia')
    ap.add_argument('--tamanho', type=int, default=800)
    ap.add_argument('--tolerancia', type=int, default=22, help='quanto do claro conta como fundo (padrão 22)')
    args = ap.parse_args()

    img = ImageOps.exif_transpose(Image.open(args.entrada)).convert('RGB')
    fundo = mascara_fundo(img, args.tolerancia)
    pessoa = ImageOps.invert(fundo)
    caixa = pessoa.getbbox()
    if not caixa:
        print('Não encontrei a pessoa na foto (o fundo precisa ser claro e liso).', file=sys.stderr)
        return 1

    # quadrado do peito para cima: largura da pessoa, topo um pouco acima da cabeça
    esq, topo, dir_, base = caixa
    lado = min(img.width, int((dir_ - esq) * 1.05), base - topo)
    cx = (esq + dir_) // 2
    x0 = max(0, min(img.width - lado, cx - lado // 2))
    y0 = max(0, topo - int(lado * 0.06))
    recorte = (x0, y0, x0 + lado, y0 + lado)
    foto = img.crop(recorte).resize((args.tamanho, args.tamanho), Image.LANCZOS)
    mascara = pessoa.crop(recorte).resize((args.tamanho, args.tamanho), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))

    # acabamento da pessoa
    foto = ImageOps.autocontrast(foto, cutoff=0.4)
    foto = ImageEnhance.Contrast(foto).enhance(1.06)
    r, g, b = foto.split()
    foto = Image.merge('RGB', (r.point(lambda v: min(255, int(v * 1.02))), g, b.point(lambda v: int(v * 0.97))))
    foto = foto.filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))

    final = Image.composite(foto, fundo_estudio(args.tamanho, FUNDOS[args.fundo]), mascara)
    Path(args.saida).parent.mkdir(parents=True, exist_ok=True)
    final.save(args.saida, 'JPEG', quality=88, optimize=True, progressive=True)
    print(f'Salvo em {args.saida} ({args.tamanho}x{args.tamanho}, fundo {args.fundo}).')
    if lado < args.tamanho:
        print(f'Aviso: o recorte tinha {lado}px e foi aumentado para {args.tamanho}px. Use a foto original em tamanho maior para mais nitidez.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
