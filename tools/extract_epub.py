"""Local, loss-aware EPUB extraction. Original EPUB is never modified."""
import argparse
import hashlib
import json
import posixpath
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from urllib.parse import unquote


def local(tag):
    return tag.rsplit('}', 1)[-1]


def clean(text):
    return re.sub(r'\s+', ' ', text or '').strip()


def extract(source, output):
    raw = source.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    with zipfile.ZipFile(source) as archive:
        if any(i.flag_bits & 1 for i in archive.infolist()):
            raise ValueError('Encrypted ZIP entries are unsupported')
        container = ET.fromstring(archive.read('META-INF/container.xml'))
        opf_path = next(e.attrib['full-path'] for e in container.iter() if local(e.tag) == 'rootfile')
        package = ET.fromstring(archive.read(opf_path))
        base = posixpath.dirname(opf_path)

        def resolve(href, folder=base):
            return posixpath.normpath(posixpath.join(folder, unquote(href)))

        encryption = []
        if 'META-INF/encryption.xml' in archive.namelist():
            enc = ET.fromstring(archive.read('META-INF/encryption.xml'))
            encryption = [e.get('URI') for e in enc.iter() if local(e.tag) == 'CipherReference']
        metadata = {}
        meta = next(e for e in package if local(e.tag) == 'metadata')
        for e in meta:
            metadata.setdefault(local(e.tag), []).append({'value': clean(''.join(e.itertext())), 'attributes': e.attrib})
        manifest = {e.get('id'): dict(e.attrib) for e in package.iter() if local(e.tag) == 'item'}
        spine = [e for e in package.iter() if local(e.tag) == 'itemref']
        toc = []
        ncx = next((e for e in manifest.values() if e.get('media-type') == 'application/x-dtbncx+xml'), None)
        nav = next((e for e in manifest.values() if 'nav' in e.get('properties', '').split()), None)
        if nav:
            navpath = resolve(nav['href'])
            root = ET.fromstring(archive.read(navpath))
            tocnav = next((e for e in root.iter() if local(e.tag) == 'nav' and 'toc' in e.get('{http://www.idpf.org/2007/ops}type', '').split()), None)
            if tocnav is not None:
                def walk_nav(e, depth=0):
                    for child in e:
                        if local(child.tag) == 'a':
                            toc.append({'title': clean(''.join(child.itertext())), 'href': resolve(child.get('href', ''), posixpath.dirname(navpath)), 'depth': depth})
                        walk_nav(child, depth + (local(child.tag) == 'ol'))
                walk_nav(tocnav)
        if not toc and ncx:
            ncxpath = resolve(ncx['href'])
            root = ET.fromstring(archive.read(ncxpath))
            def walk_ncx(e, depth=0):
                for child in e:
                    if local(child.tag) == 'navPoint':
                        label = next((x for x in child if local(x.tag) == 'navLabel'), None)
                        content = next((x for x in child if local(x.tag) == 'content'), None)
                        if content is not None:
                            toc.append({'title': clean(''.join(label.itertext())) if label is not None else '', 'href': resolve(content.get('src', ''), posixpath.dirname(ncxpath)), 'depth': depth})
                        walk_ncx(child, depth + 1)
                    elif local(child.tag) == 'navMap':
                        walk_ncx(child, depth)
            walk_ncx(root)
        documents, blocks, warnings = [], [], []
        block_tags = {'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'figcaption', 'td', 'th', 'pre', 'dt', 'dd'}
        for order, ref in enumerate(spine):
            item = manifest[ref.get('idref')]
            href = resolve(item['href'])
            if href in encryption:
                raise ValueError('Encrypted content is unsupported: ' + href)
            docraw = archive.read(href)
            try:
                tree = ET.fromstring(docraw)
            except ET.ParseError as exc:
                raise ValueError(f'Cannot safely parse XHTML {href}: {exc}') from exc
            body = next((e for e in tree.iter() if local(e.tag) == 'body'), None)
            if body is None:
                warnings.append('Missing body: ' + href)
                continue
            docid = f'd{order + 1:03}'
            docblocks = []
            offset = 0
            def visit(e, xpath):
                nonlocal offset
                tag = local(e.tag)
                if tag in {'script', 'style'}:
                    return
                if tag in block_tags and not any(local(x.tag) in block_tags for x in e.iter() if x is not e):
                    text = clean(''.join(e.itertext()))
                    if text:
                        block = {'id': f'{docid}-b{len(docblocks) + 1:05}', 'document_id': docid,
                                 'kind': tag, 'text': text,
                                 'source': {'href': href, 'element_id': e.get('id'), 'xpath': xpath,
                                            'normalized_text_start': offset, 'normalized_text_end': offset + len(text)},
                                 'links': [{'text': clean(''.join(x.itertext())), 'href': x.get('href'), 'type': x.get('{http://www.idpf.org/2007/ops}type')} for x in e.iter() if local(x.tag) == 'a'],
                                 'images': [x.get('src') for x in e.iter() if local(x.tag) == 'img']}
                        blocks.append(block)
                        docblocks.append(block)
                        offset += len(text) + 1
                        return
                counts = {}
                for child in e:
                    name = local(child.tag)
                    counts[name] = counts.get(name, 0) + 1
                    visit(child, f'{xpath}/{name}[{counts[name]}]')
            visit(body, '/html[1]/body[1]')
            titles = [t['title'] for t in toc if t['href'].split('#')[0] == href]
            headings = [b['text'] for b in docblocks if b['kind'].startswith('h')]
            documents.append({'id': docid, 'spine_index': order, 'linear': ref.get('linear', 'yes'), 'href': href,
                              'sha256': hashlib.sha256(docraw).hexdigest(), 'toc_titles': titles, 'headings': headings,
                              'block_ids': [b['id'] for b in docblocks], 'characters': sum(len(b['text']) for b in docblocks),
                              'images': [dict(e.attrib) for e in body.iter() if local(e.tag) == 'img']})
            alltext = clean(''.join(body.itertext()))
            selected = sum(len(b['text']) for b in docblocks)
            if len(alltext) > selected + max(50, int(len(alltext) * .02)):
                warnings.append(f'Possible unclassified text in {href}: body={len(alltext)}, blocks={selected}')
        result = {'schema_version': 1, 'source_file': source.name, 'source_sha256': digest,
                  'metadata': metadata, 'toc': toc, 'documents': documents, 'blocks': blocks,
                  'warnings': warnings, 'position_basis': 'Original XHTML path + element id/local-name xpath; offsets refer only to extracted normalized document text, NOT original bytes or print pages.',
                  'analysis_status': 'Text extracted only; arguments and author intent have not been inferred.'}
    output.mkdir(parents=True, exist_ok=True)
    (output / 'book.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    sections = ['# ' + metadata.get('title', [{'value': source.stem}])[0]['value'], '', '此文件为阅读副本；段落定位以 book.json 为准。', '']
    lookup = {b['id']: b for b in blocks}
    for doc in documents:
        sections.extend(['## ' + ' / '.join(doc['toc_titles'] or doc['headings'][:1] or [doc['href']]), ''])
        for blockid in doc['block_ids']:
            sections.extend([f'[{blockid}] ' + lookup[blockid]['text'], ''])
    (output / 'reading.md').write_text('\n'.join(sections), encoding='utf-8')
    summary = {'metadata': metadata, 'toc': toc, 'documents': [{k: d[k] for k in ('id', 'href', 'toc_titles', 'characters', 'headings')} for d in documents],
               'counts': {'documents': len(documents), 'toc_entries': len(toc), 'blocks': len(blocks), 'characters': sum(len(b['text']) for b in blocks)}, 'warnings': warnings}
    (output / 'inspection.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    extract(args.source, args.output)
