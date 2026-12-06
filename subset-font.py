from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent
text = ''.join(p.read_text(encoding='utf-8') for p in (root/'dist').glob('*.js'))
text += (root/'dist/index.html').read_text(encoding='utf-8')
text += ''.join(chr(i) for i in range(32, 127))
font_path = root/'dist/fonts/book-serif.ttf'
font = TTFont(font_path)
options = subset.Options()
options.name_IDs = ['*']
options.name_legacy = True
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
font.save(root/'dist/fonts/book-serif-subset.ttf')
print('Subset saved:', (root/'dist/fonts/book-serif-subset.ttf').stat().st_size, 'bytes')
