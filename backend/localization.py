"""Bundled translations for public interface copy and approved RAG evidence.

No cloud translation calls; customer messages and private data stay local.
Document IDs, source URLs, model choice and persisted records are unchanged.
"""
from functools import lru_cache
from pathlib import Path
import json,re,unicodedata

ROOT=Path(__file__).resolve().parents[1]/'shared/locales'
LANGUAGE_NAMES={
    'ar':'Arabic (العربية)','en':'English','nl':'Dutch (Nederlands)',
    'de':'German (Deutsch)','zh':'Simplified Chinese (简体中文)',
    'ko':'Korean (한국어)','es':'Spanish (Español)','id':'Indonesian (Bahasa Indonesia)',
    'ms':'Malay (Bahasa Melayu)','tr':'Turkish (Türkçe)',
    'ja':'Japanese (日本語)','fi':'Finnish (Suomi)',
}
FOREIGN_LANGUAGES=frozenset(LANGUAGE_NAMES)-{'ar','en'}

def normalize(text):
    return ' '.join(unicodedata.normalize('NFC',text).replace('’',"'").replace('‘',"'").split())

@lru_cache(maxsize=12)
def dictionary(language):
    if language not in LANGUAGE_NAMES or language=='en':return {}
    entries=json.loads((ROOT/(language+'.json')).read_text(encoding='utf-8'))
    reviewed=json.loads((ROOT/'reviewed.json').read_text(encoding='utf-8'))
    entries.update({source:values[language] for source,values in reviewed.items() if values.get(language)})
    return entries

@lru_cache(maxsize=12)
def lookup(language):
    entries=dictionary(language)
    return ({normalize(k):v for k,v in entries.items()},
            {normalize(k).casefold():v for k,v in entries.items()},
            {normalize(v) for v in entries.values()})

@lru_cache(maxsize=12)
def patterns(language):
    result=[]
    for key,value in sorted(dictionary(language).items(),key=lambda pair:-len(pair[0])):
        matches=list(re.finditer(r'\{(\d+)\}',key))
        if not matches or any(m[0] not in value for m in matches):continue
        cursor=0;regex='';indices=[]
        for match in matches:
            regex+=re.escape(key[cursor:match.start()])+r'(.+?)';indices.append(int(match[1]));cursor=match.end()
        regex+=re.escape(key[cursor:]);result.append((re.compile('^'+regex+'$',re.S),indices,value))
    return result

def translate(text,language,depth=0):
    if language not in LANGUAGE_NAMES or language=='en' or not isinstance(text,str) or not text or depth>10 or text.startswith(('https://','http://','mailto:','tel:','data:')) or re.fullmatch('[A-Z]{2}',text.strip()) or re.fullmatch(r'(?=.*[A-Z])(?=.*\d)[A-Z\d_-]+',text.strip()) or re.fullmatch(r'[\w-]+\.(?:png|svg|jpe?g|mp4|vtt|csv)',text.strip(),re.I):return text
    entries=dictionary(language);key=text.strip()
    if key in entries:return text[:len(text)-len(text.lstrip())]+entries[key]+text[len(text.rstrip()):]
    indexed,folded,own=lookup(language);normalized=normalize(key)
    if normalized in indexed:return indexed[normalized]
    if normalized in own:return text
    if normalized.casefold() in folded:return folded[normalized.casefold()]
    paragraphs=re.split(r'(\n\n+)',text)
    if len(paragraphs)>1:return ''.join(translate(part,language,depth+1) for part in paragraphs)
    for pattern,indices,target in patterns(language):
        match=pattern.fullmatch(key)
        if match:
            args={index:translate(match[i+1],language,depth+1) for i,index in enumerate(indices)}
            return re.sub(r'\{(\d+)\}',lambda m:args.get(int(m[1]),m[0]),target)
    citation=re.fullmatch(r'(.+?)(\s+\[\d+\])',text,re.S)
    if citation:return translate(citation[1],language,depth+1)+citation[2]
    pieces=re.split(r'(\n+|\s+[·+]\s+|(?<=[.!?])\s+(?=[A-Z]))',text)
    if len(pieces)>1:return ''.join(translate(piece,language,depth+1) for piece in pieces)
    counted=re.fullmatch(r'([\d\s/.,%–—-]+)\s+(.+)',key)
    if counted:
        value=translate(counted[2],language,depth+1)
        if value!=counted[2]:return counted[1]+' '+value
    suffix=re.fullmatch(r'(.+?)(\s*[:*…]+)',key)
    if suffix:
        value=translate(suffix[1],language,depth+1)
        if value!=suffix[1]:return value+suffix[2]
    labelled=re.fullmatch(r'(.+?):\s+(.+)',key,re.S)
    if labelled:
        a,b=(translate(labelled[i],language,depth+1) for i in (1,2))
        if a!=labelled[1] or b!=labelled[2]:return a+': '+b
    return text

def localize_sources(sources,language):
    return [{**source,'title':translate(source['title'],language),'excerpt':translate(source['excerpt'],language)} for source in sources]
