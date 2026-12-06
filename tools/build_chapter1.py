"""Build only the first chapter's source payload and its original illustrations."""
import json
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
book = json.loads((root / 'data/中国文化的精神/book.json').read_text(encoding='utf-8'))
blocks = [b for b in book['blocks'] if b['document_id'] == 'd008']
images = []
target = root / 'dist/readings/chapter1'
target.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(root / 'Book/中国文化的精神.epub') as archive:
    for name, before, caption in [('t7.jpg', 18, '敦煌悬泉遗址月令材料'), ('t15.jpg', 19, '汉画像石荷塘渔猎图'), ('t24.jpg', 48, '郭熙《早春图》')]:
        (target / name).write_bytes(archive.read('OEBPS/Images/' + name))
        images.append({'url': 'readings/chapter1/' + name, 'before': f'd008-b{before:05}', 'caption': caption, 'status': '原 EPUB 插图，未进行图中文字识别'})
payload = {'source': {'file': book['source_file'], 'sha256': book['source_sha256'], 'href': 'OEBPS/Text/chapter4.xhtml', 'document_id': 'd008', 'print_pages': None}, 'blocks': blocks, 'images': images}
(root / 'dist/chapter1-source.js').write_text('export const chapter1Source = ' + json.dumps(payload, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
print('Built', len(blocks), 'source blocks and', len(images), 'original images')
