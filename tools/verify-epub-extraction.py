"""Read-only source/XHTML locator verification, independent of authored analysis."""
import json,re,zipfile,hashlib,argparse,xml.etree.ElementTree as ET
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('extraction',type=Path);p.add_argument('report',type=Path);args=p.parse_args()
root=Path(__file__).resolve().parent.parent
book=json.loads(args.extraction.read_text(encoding='utf-8'));original=root/'Book'/book['source_file']
assert hashlib.sha256(original.read_bytes()).hexdigest()==book['source_sha256']
normalize=lambda s:re.sub(r'\s+',' ',s).strip()
count=0
with zipfile.ZipFile(original) as z:
    for d in book['documents']:
        raw=z.read(d['href']);assert hashlib.sha256(raw).hexdigest()==d['sha256']
        tree=ET.fromstring(raw)
        for b in (b for b in book['blocks'] if b['document_id']==d['id']):
            el=None
            for i,segment in enumerate(b['source']['xpath'].strip('/').split('/')):
                name,index=re.fullmatch(r'(.+)\[(\d+)\]',segment).groups();index=int(index)
                if i==0:
                    assert tree.tag.split('}')[-1]==name and index==1;el=tree
                else:el=[x for x in el if x.tag.split('}')[-1]==name][index-1]
            assert normalize(''.join(el.itertext()))==b['text'],b['id']
            count+=1
report={'file':book['source_file'],'sha256':book['source_sha256'],'documents':len(book['documents']),'verifiedBlocks':count,'mechanicalChecks':'passed','limits':'只证明文件、原文及位置吻合，不证明分析或外部事实正确。'}
args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Verified all',count,'block locators and',len(book['documents']),'original document hashes')
