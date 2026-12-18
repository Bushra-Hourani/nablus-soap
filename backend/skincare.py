"""The company's verified category membership, never ingredient-benefit inference."""
import json,re,unicodedata
from pathlib import Path
from .localization import translate,FOREIGN_LANGUAGES

DATA=json.loads((Path(__file__).resolve().parents[1]/'shared/skincare.json').read_text(encoding='utf-8'))
CONCERNS=DATA['concerns']
ALIASES={
    'acne':r'\bacne\b|akne|sivilce|ニキビ|にきび|حب الشباب|حبوب الوجه',
    'aging':r'\b(?:wrinkles?|aging|ageing|fine lines)\b|kırış|yaşlan|rypp|ikäänty|しわ|シワ|老化|تجاعيد|شيخوخه',
    'blackheads':r'\b(?:blackheads?|dark spots?)\b|siyah nokta|koyu leke|mustapää|tummat läisk|tummat läisk|tummia läisk|毛穴の黒ずみ|黒ずみ|シミ|しみ|رووس سوداء|الرووس السوداء|بقع داكنه|البقع الداكنه',
    'dry-skin':r'\bdry skin\b|kuru cilt|kuiva iho|kuivalle iholle|乾燥肌|(?:بشر\S*\s+(?:\S+\s+)?(?:ال)?جافه)|جفاف البشره',
}
ALIASES['acne']+=r'|akne|acné|jerawat|痤疮|痘痘|여드름'
ALIASES['aging']+=r'|rimpel|verouder|falten|alterung|arrugas|envejec|kerut|penuaan|皱纹|衰老|주름|노화'
ALIASES['blackheads']+=r'|mee-eters|donkere vlek|mitesser|dunkle fleck|puntos negros|manchas oscuras|komedo|flek hitam|bintik hitam|黑头|色斑|黑斑|블랙헤드|잡티|다크 스팟'
ALIASES['dry-skin']+=r'|droge huid|trockene haut|piel seca|kulit kering|干性皮肤|干燥肌肤|건성 피부|건조한 피부'
def normalized(text):
    text=unicodedata.normalize('NFKC',text).casefold()
    return re.sub(r'[\u064b-\u065f\u0670\u0640]','',text).translate(str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ؤ':'و','ى':'ي','ة':'ه'}))
def matched_concerns(text):
    value=re.sub(r'\bلل(?=[\u0621-\u064a])','ال',normalized(text))
    return [c for c in CONCERNS if re.search(ALIASES[c['id']],value)]
def classified_products(concern,products):
    active={p['id']:p for p in products if p['active']}
    return [active[p['id']] for p in concern['products'] if p['id'] in active]
def source_text(concern,language,products):
    ar=language=='ar';key='ar' if ar else 'en'
    full=('، ' if ar else ', ').join(p[key] for p in concern['products'])
    available=classified_products(concern,products)
    available_names=('، ' if ar else ', ').join(p[key] for p in available)
    active={p['id'] for p in available}
    missing=('، ' if ar else ', ').join(p[key] for p in concern['products'] if p['id'] not in active)
    if ar:
        text=f"اقتراحات شركة نابلس ضمن قسم {concern['ar']}: {full}. المعروض في مجموعتنا: {available_names or 'لا يوجد حالياً'}."
        if missing:text+=f' غير معروض هنا: {missing}.'
        return text+' هذا تصنيف الشركة، وليس علاجاً طبياً أو ضماناً لملاءمة المنتج. لا تتوفر أدلة فوائد طبية أو قوائم مكونات كاملة في هذه المصادر.'
    if language in FOREIGN_LANGUAGES:
        names=lambda values:', '.join(translate(p['en'],language) for p in values)
        text=translate('Nablus Soap Company suggestions under {0}: {1}. Listed in our catalog: {2}.',language)
        text=text.replace('{0}',translate(concern['en'],language)).replace('{1}',names(concern['products'])).replace('{2}',names(available) or translate('none currently',language))
        if missing:text+=' '+translate('Not listed here: {0}.',language).replace('{0}',names([p for p in concern['products'] if p['id'] not in active]))
        return text+' '+translate('This is the company’s classification, not a medical treatment or guarantee of suitability. These sources do not establish medical benefits or provide full ingredient lists.',language)
    text=f"Nablus Soap Company suggestions under {concern['en']}: {full}. Listed in our catalog: {available_names or 'none currently'}."
    if missing:text+=' Not listed here: '+missing+'.'
    return text+' This is the company’s classification, not a medical treatment or guarantee of suitability. These sources do not establish medical benefits or provide full ingredient lists.'

def summary_is_grounded(answer,passages,products):
    """Reject medical promises and recommendations absent from the verified lists."""
    concerns=[c for c in CONCERNS if any(p.id=='skincare-'+c['id'] for p in passages)]
    if not concerns:return True
    text=normalized(answer)
    company=bool(re.search(r'\bcompany\b|şirket|会社|yrity|شركه|الشركه',text))
    negative=r'not (?:a |medical )*(?:treatments?|medical advice|medical)|tıbbi (?:bir )?tedavi değildir|ei (?:ole )?(?:lääketieteelli\S* )?hoito\S*|(?:医学的な|医療的な)?治療では(?:ありません|ない)|(?:ليس|ليست|وليست|وليس).*?(?:علاج|طبي)'
    if not company or not re.search(negative,text):return False
    stripped=re.sub(negative,'',text)
    if re.search(r'tedavi eder|iyileştir|azaltır|giderir|hoitaa|parantaa|vähentää|poistaa|治す|治療する|改善|防ぐ|除去|保湿',stripped):return False
    if re.search(r'\b(?:cures?|treats?|treatments?|heals?|prevents?|reduces?|reverses?|eliminates?|fades?|guarantees?|helps?|improves?|removes?|moisturi\w*|hydrat\w*|nourish\w*|soften\w*|antioxidant|anti-inflammatory)\b|يعالج|تعالج|يشفي|تشفي|يمنع|تمنع|يزيل|تزيل|يخفف|تخفف|يرطب|ترطب|يساعد|تساعد|ينعم|مضاد|يفتح|تفتح|مضمون',stripped):return False
    allowed={p['id'] for c in concerns for p in c['products']}
    from .soap_rag import mentions_product
    if any(p['id'] not in allowed and mentions_product(answer,p) for p in products):return False
    missing=[p for c in concerns for p in c['products'] if p['id'] not in {i['id'] for i in classified_products(c,products)}]
    if any(normalized(p['ar']) in text or normalized(p['en']) in text for p in missing) and not re.search(r'not (?:listed|available)|غير (?:معروض|متاح)|ليست (?:معروضه|متاحه)',text):return False
    return True
