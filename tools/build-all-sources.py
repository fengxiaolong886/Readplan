"""Extract original body-chapter media without changing original EPUB or text."""
import json, posixpath, zipfile, re, xml.etree.ElementTree as ET
from pathlib import Path

root=Path(__file__).resolve().parent.parent
book=json.loads((root/'data/中国文化的精神/book.json').read_text(encoding='utf-8'))
sources={}
with zipfile.ZipFile(root/'Book/中国文化的精神.epub') as archive:
    for number in range(1,11):
        doc=next(d for d in book['documents'] if d['id']==f'd{number+7:03}')
        blocks=[b for b in book['blocks'] if b['document_id']==doc['id']]
        images=[]
        if number==1:
            # Preserve the first chapter's verified captions and URLs.
            original=(root/'dist/chapter1-source.js').read_text(encoding='utf-8')
            sources[number]=json.loads(original.split(' = ',1)[1].rstrip().rstrip(';'))
            continue
        body=ET.fromstring(archive.read(doc['href'])).find('{*}body')
        pending=[];cursor=0;roles={}
        block_tags={'p','h1','h2','h3','h4','h5','h6','li','blockquote','figcaption','td','th','pre','dt','dd'}
        for el in body.iter():
            if el.tag.split('}')[-1]=='img':
                src=el.get('src');member=posixpath.normpath(posixpath.join(posixpath.dirname(doc['href']),src))
                folder=root/f'dist/readings/chapter{number}';folder.mkdir(parents=True,exist_ok=True)
                name=posixpath.basename(member);(folder/name).write_bytes(archive.read(member))
                pending.append({'url':f'readings/chapter{number}/{name}','status':'原 EPUB 插图，未OCR；未添加分析标记'})
            # Extractor body text blocks have their own matching element text.
            is_block=el.tag.split('}')[-1] in block_tags and not any(x is not el and x.tag.split('}')[-1] in block_tags for x in el.iter())
            if is_block and cursor<len(blocks) and re.sub(r'\s+',' ',''.join(el.itertext())).strip()==blocks[cursor]['text']:
                block=blocks[cursor]
                cls=el.get('class','')
                roles[block['id']]='原书标题' if block['kind'].startswith('h') else '原书图注' if 'tuzhu' in cls else '书内独立引文 · 归属见上下文' if 'yinwen' in cls else '作者正文 · 含解释与内嵌引文'
                for image in pending:
                    caption=block['text'] if 'tuzhu' in el.get('class','') or el.tag.split('}')[-1]=='figcaption' else '原书插图（相邻正文见下方）'
                    image.update(before=block['id'],caption=caption)
                    images.append(image)
                pending=[];cursor+=1
        if cursor!=len(blocks):raise ValueError(f'Text placement mismatch chapter {number}: {cursor}/{len(blocks)}')
        if pending:
            for image in pending:image.update(before=blocks[-1]['id'],caption='章末原书插图');images.append(image)
        if len(images)!=len(doc['images']):raise ValueError(f'Image count mismatch chapter {number}')
        sources[number]={'source':{'file':book['source_file'],'sha256':book['source_sha256'],'href':doc['href'],'document_id':doc['id'],'print_pages':None},'blocks':blocks,'images':images,'sourceRoles':roles}
(root/'dist/chapter-sources.js').write_text('export const chapterSources = '+json.dumps(sources,ensure_ascii=False)+';\n',encoding='utf-8')
print('Built ten body chapter sources:',[(n,len(s['blocks']),len(s['images'])) for n,s in sources.items()])
