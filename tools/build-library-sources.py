"""Build per-book originals. Book IDs, not reused document IDs, own the sources."""
import json,hashlib,zipfile,xml.etree.ElementTree as ET,re
from pathlib import Path
root=Path(__file__).resolve().parent.parent
config=json.loads((root/'content/books.json').read_text(encoding='utf-8'))
old_text=(root/'dist/chapter-sources.js').read_text(encoding='utf-8')
old=json.loads(old_text.split(' = ',1)[1].rstrip().rstrip(';'))
library={'china-spirit':old}
for key,info in config.items():
    if key=='china-spirit':continue
    book=json.loads((root/info['sourcePath']).read_text(encoding='utf-8'))
    raw=root/'Book'/book['source_file']
    if hashlib.sha256(raw.read_bytes()).hexdigest()!=book['source_sha256']:raise ValueError('Original fingerprint mismatch')
    units={}
    with zipfile.ZipFile(raw) as z:
        for unit in info['units']:
            doc=next(d for d in book['documents'] if d['id']==unit['document'])
            blocks=[b for b in book['blocks'] if b['document_id']==doc['id']]
            if doc['images']:raise ValueError('Implement original media support before claiming this book has none')
            body=ET.fromstring(z.read(doc['href'])).find('{*}body')
            elements=[]
            tags={'p','h1','h2','h3','h4','h5','h6','li','blockquote','figcaption','td','th','pre','dt','dd'}
            for el in body.iter():
                if el.tag.split('}')[-1] in tags and not any(x is not el and x.tag.split('}')[-1] in tags for x in el.iter()):
                    text=re.sub(r'\s+',' ',''.join(el.itertext())).strip()
                    if text:elements.append(text)
            if elements!=[b['text'] for b in blocks]:raise ValueError('Raw XHTML mismatch '+doc['id'])
            roles={};speaker=None
            for block in blocks:
                text=block['text'];num=int(block['id'].split('-b')[1])
                if re.match(r'^\[\d+\]',text):role='书内说明性脚注 · 未单列署名，不推断作者'
                elif text in ('对话实录：','对话实录:','对话实录'):role='原书结构提示 · 以下为对话'
                elif block['kind'].startswith('h') or num in (1,2):role='原书篇名 / 标题'
                elif doc['id'] in ('d015','d016','d017'):
                    if num==3:role='原书对谈署名'
                    elif num==4:role='原书题前摘句 · 归属与语境见正文'
                    elif num in (5,6):role='原书时间 / 地点'
                    else:
                        match=re.match(r'^(许倬云|李善友|许纪霖|余世存)[：:]',text)
                        if match:speaker=match.group(1)
                        if doc['id']=='d017' and num==7:speaker='许倬云'
                        role=(speaker+' · 发言（本段或前文标明）') if speaker else '对谈原文 · 说话人见上下文'
                elif doc['id']=='d004':role='李善友序文 · 内嵌引语另看上下文'
                elif doc['id']=='d018':role='汤向阳文章 · 内嵌引语另看上下文'
                elif doc['id']=='d019':role='冯俊文后记 · 内嵌引语另看上下文'
                else:role='许倬云讲述 / 导言 / 结语 · 内嵌引语另看上下文'
                roles[block['id']]=role
            units[str(unit['number'])]={'source':{'file':book['source_file'],'sha256':book['source_sha256'],'href':doc['href'],'document_id':doc['id'],'print_pages':None},'blocks':blocks,'images':[],'sourceRoles':roles}
    included={u['document'] for u in info['units']}
    extras=[{'title':' / '.join(d['toc_titles'] or d['headings'] or [d['href']]),'document_id':d['id'],'blocks':[b for b in book['blocks'] if b['document_id']==d['id']]} for d in book['documents'] if d['id'] not in included and d['block_ids']]
    library[key]=units
    (root/f'dist/{key}-extras.json').write_text(json.dumps(extras,ensure_ascii=False),encoding='utf-8')
(root/'dist/library-sources.js').write_text('export const librarySources = '+json.dumps(library,ensure_ascii=False)+';\n',encoding='utf-8')
print('Built per-book source text; verified new book XHTML and fingerprint')
