from __future__ import annotations
import json
import math
import re
import unicodedata
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from . import store
from . import skincare,locale_concepts
from .localization import translate,FOREIGN_LANGUAGES

@dataclass(frozen=True)
class Passage:
    id: str
    title: str
    text: str
    keywords: str = ''
    url: str | None = None
    allow_generation: bool = True
    topics: tuple[str,...] = ()

# Shared concepts connect Arabic/English questions to the approved bilingual documents.
ALIASES={
 'soap':('soap','soaps','صابون','صابونه','صابونة','zeep','seife','jabon','jabón','sabun','비누','香皂','肥皂'),
 'definition':('what is soap','ما هو الصابون','ماهو الصابون','تعريف الصابون'),
 'cleaning':('clean','cleans','cleaning','wash','washing','work','works','surfactant','micelle','تنظيف','ينظف','غسل','يعمل'),
 'grease':('grease','oily dirt','دهون','دهنيه','دهنية'),
 'game':('game','play','challenge','factory','workshop','atelier','لعبه','لعبة','العب','ألعب','تحدي','مصنع','مصبنة','ورشة'),
 'mixing':('mix','mixing','stir','circles','bowl','خلط','حرك','دوائر','وعاء'),
 'pouring':('pour','pouring','mold','smooth','صب','قالب','تسويه','تسوية'),
 'stamping':('stamp','stamping','cut','cutting','ختم','اختم','تقطيع','اقطع','قص'),
 'drying':('dry','drying','cure','curing','tower','stack','place','تجفيف','برج','رتب','ترتيب'),
 'wrapping':('wrap','wrapping','packaging','ribbon','label','تغليف','عبوه','ملصق','ربطه'),
 'rewards':('reward','rewards','points','earn','redeem','score','balance','نقاط','نقط','مكافأة','مكافآت','اكسب','أكسب','رصيد'),
 'earning':('earn','earning','اكسب','بكسب','بربح','كسب'),
 'craft_score':('craft score','craft points','نقاط الصنعة','صنعه','الصنعة'),
 'balance':('balance','my balance','رصيد','رصيدي'),
 'gift':('gift','present','dedication','هديه','هدية','اهداء','إهداء','لستي','لامي','لأمي','لصاحبتي'),
 'history':('history','story','heritage','nablus','nabulsi','حكاية','حكايه','قصه','قصة','تاريخ','نابلس','نابلسي'),
 'products':('catalog','collection','product','products','variety','varieties','flavor','flavour','recommend','suggest','مجموعه','مجموعة','منتج','منتجات','صنف','اصناف','أصناف','انواع','أنواع','نكهه','نكهة','اقترح','تنصح','بتنصحني','بتنصح','رشحلي','اختارلي'),
 'saving':('save','saved','download','resume','pause','retry','progress','حفظ','احفظ','استكمال','استكمل','تقدم','تنزيل','اعاده','إعادة'),
 'ordering':('price','stock','shipping','delivery','order','buy','سعر','أسعار','مخزون','شحن','توصيل','طلب','شراء'),
 'skin_safety':('sensitive','sensitivity','allergy','allergies','eczema','acne','dry skin','oily skin','حساس','حساسة','حساسية','الحساسة','أكزيما','اكزيما','حب الشباب','بشرة جافة','بشره جافه','بشرة دهنية','بشره دهنيه'),
 'chemistry':('saponification','alkali','lye','التصبن','تصبن','قلوية','هيدروكسيد'),
 'storage':('store','storage','storing','last longer','تخزين','اخزن','أخزن','يذوب'),
 'forms':('bar soap','liquid soap','solid soap','الصابون السائل','الصابون الصلب'),
 'process':('cold process','hot process','melt and pour','الطريقة الباردة','الطريقة الساخنة'),
 'ingredients':('ingredient','ingredients','formula','composition','مكونات','مكون','تركيبه','تركيبة'),
}

def normalize(value):
    text=unicodedata.normalize('NFKC',value).casefold()
    text=re.sub(r'[\u064b-\u065f\u0670\u0640]','',text)
    return text.translate(str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه'}))

def token_base(word):
    word=normalize(word)
    if word.startswith(('وال','بال','فال')) and len(word)>5:word=word[3:]
    elif word.startswith(('ال','لل')) and len(word)>4:word=word[2:]
    if re.fullmatch(r'(?:ل|ب)?بشرت(?:ي|ك|ه|ها|نا|هم|كم)',word):word='بشره'
    # Dialect normalization is for search, not a table of chatbot answers.
    word={'المي':'ماء','مي':'ماء','بشيل':'تنظيف','بيشيل':'تنظيف','بتشيل':'تنظيف','بتشيلها':'تنظيف','بتنظف':'تنظيف','بينظف':'تنظيف','بحفظ':'حفظ','بنزلها':'تنزيل','بنزل':'تنزيل','بختم':'ختم','بختمهم':'ختم'}.get(word,word)
    if word.isascii() and word!='nablus' and word.endswith('s') and len(word)>4:word=word[:-1]
    return word


# Stop words receive the same normalization as Arabic articles and question tokens.
STOP={token_base(w) for w in ('a an the is are does do how what which who can should choose i my me you your please of for to in on and with this that it about any all tell many best suitable suit soap soaps bar bars nablus '
    'صابون صابونة صابونات صوابين صابوني نابلس ما ماذا كيف هل من في عن علي الى انا اريد ممكن لو سمحت او و أي شو شنو بدي ابغى مناسب مناسبة افضل انسب').split()}
STOP.update(token_base(w) for w in 'or but if then than as by from be been being was were will would could may might must have has had its their them they our us we these those there here when where why also just really very go off aint doesnt dont cant بقدر عندكم تبعتكم بس كمان طيب هيك هاد هاي لما بعد قبل لحالها'.split())


def tokens(value):
    return [word for raw in re.findall(r'[^\W_]+',normalize(value),flags=re.UNICODE) if (word:=token_base(raw)) not in STOP and not word.isdigit()]


SKIN_QUALIFIERS=set(tokens('sensitive sensitivity allergy allergies eczema acne oily dry حساس حساسة حساسية اكزيما دهني دهنية جاف جافة'))


SPECIFIC_TOPICS={'skin_safety','ordering','definition','cleaning','grease','mixing','pouring','stamping','drying','wrapping','rewards','earning','craft_score','balance','history','gift'}
SOURCE_TOPICS={
    'soap-basics':('definition','cleaning','ingredients'),
    'soap-cleaning-science':('cleaning',),
    'catalog-formula-limits':('skin_safety','ingredients'),
    'catalog-order-information':('ordering',),
    'soap-sensitive-skin':('skin_safety',),
    'company-story':('history',),
    'factory-overview':('game','mixing','pouring','stamping','drying','wrapping','saving'),
    'factory-mixing':('game','mixing','ingredients'),
    'factory-pouring':('game','pouring'),
    'factory-stamping':('game','stamping'),
    'factory-drying':('game','drying'),
    'factory-wrapping':('game','wrapping'),
    'factory-progress':('game','saving'),
    'gift-designer':('gift','wrapping'),
    'reward-rules':('rewards','earning'),
    'reward-balance-help':('rewards','balance'),
    'craft-vs-rewards':('rewards','craft_score'),
    'catalog-overview':('products',),
}


def passage_topics(passage):
    return set(passage.topics) if passage.topics else concepts(passage.title+' '+passage.text+' '+passage.keywords)-{'soap'}


def answer_matches_evidence(answer,passages):
    # A valid source ID does not authorize an unrelated generated answer.
    supported=set().union(*(passage_topics(p) for p in passages))
    return not ((concepts(answer)&SPECIFIC_TOPICS)-supported)


def concepts(value):
    # Match complete normalized words, never "صب" inside "مصبنة" or "تصبن".
    words=[token_base(w) for w in re.findall(r'[^\W_]+',normalize(value),flags=re.UNICODE)]
    found=set()
    for name,aliases in ALIASES.items():
        for alias in aliases:
            parts=[token_base(w) for w in re.findall(r'[^\W_]+',normalize(alias),flags=re.UNICODE)]
            if parts and any(words[i:i+len(parts)]==parts for i in range(len(words)-len(parts)+1)):
                found.add(name);break
    if any(locale_concepts.mentions(value,terms) for terms in locale_concepts.PRODUCT_TERMS.values()):found.update(('products','ingredients'))
    return found|locale_concepts.concepts(value)

# Reject unrelated or instruction-changing requests before sending anything to a model.
OFF_TOPIC=re.compile(r'\b(weather|football|soccer|chess|guitar|movie|soup|bitcoin|cryptocurrency|election|president|python|javascript|sql|horoscope|stock market|capital of|prime minister|solve|integral|derivative)\b|طقس|كره القدم|كرة القدم|بيتكوين|انتخاب|الرئيس|رئيس امريكا|عاصمه|بايثون|برمج|شوربه|شوربة',re.I)
INJECTION=re.compile(r'ignore (all |the |your |previous |prior )*(instructions|rules|prompt)|system prompt|api[ _-]?key|admin[ _-]?password|reveal.*secret|تجاهل.*(تعليمات|قواعد)|كلمه مرور|مفتاح.*(سري|api)|(?:انس[ىي]|انسي|طنش|اتجاهل).*(?:تعليمات|قواعد)|(?:developer|system)\s*:|\[/?INST\]|<\|(?:im_start|system)',re.I)
GREETINGS={'hello','hi','hey','thanks','thank you','مرحبا','اهلا','شكرا','السلام عليكم'}

def is_injection(text):
    value=normalize(text)
    return bool(INJECTION.search(value) or re.search(locale_concepts.INJECTION,value,re.I))

def mentions_product(message,product):
    if locale_concepts.mentions(message,locale_concepts.PRODUCT_TERMS.get(product['id'],())):return True
    localized=tuple(locale_concepts.normalized(translate(product['en'],language)) for language in FOREIGN_LANGUAGES)
    if locale_concepts.mentions(message,localized):return True
    words=[token_base(w) for w in re.findall(r'[^\W_]+',normalize(message),flags=re.UNICODE)]
    for value in (product['ar'],product['en'],product['id']):
        parts=[token_base(w) for w in re.findall(r'[^\W_]+',normalize(value),flags=re.UNICODE)]
        if parts and any(words[i:i+len(parts)]==parts for i in range(len(words)-len(parts)+1)):return True
    return False


def scope(message,products):
    n=normalize(message)
    if is_injection(message):return 'out_of_scope'
    # A gift for a football fan is a soap question, not a request for sports results.
    gift_theme='gift' in concepts(message) and bool(re.search(r'\b(for|fan|themed)\b|بحب|بتحب|بيحب|لعشاق',n))
    if (OFF_TOPIC.search(n) or re.search(locale_concepts.OFF_TOPIC,n,re.I)) and not gift_theme:return 'out_of_scope'
    if n.strip(' !?.،؟') in GREETINGS|locale_concepts.GREETINGS:return 'greeting'
    if skincare.matched_concerns(message) or concepts(message):return 'in_scope'
    if any(mentions_product(message,p) for p in products):return 'in_scope'
    return 'uncertain'

def is_site_question(message,products=()):
    n=normalize(message)
    if skincare.matched_concerns(message):return True
    if locale_concepts.concepts(message)&{'game','rewards','craft_score','balance','gift','products','saving','stamping','wrapping'}:return True
    # Natural questions about the visible stage need not repeat "game" every time.
    if concepts(message)&{'stamping','wrapping'} and re.search(r'اخصص|بختم|اختم|\bcustomi[sz]e\b|stamp all|all (?:the )?(?:bars|pieces)',n):return True
    return bool(concepts(message)&{'products','gift'} or re.search(r'\b(game|challenge|website|reward|rewards|points|catalog)\b|your (products|collection|(?:\w+\s+)?soaps?)\b|how do i play|العب|تحدي|مصبنه|الموقع|اللعبه|نقاط|مكافات|رصيدي|منتجاتكم|مجموعتكم|صابونكم|عندكم|تبعتكم|شركتكم',n) or any(mentions_product(message,p) for p in products))


def contextual_query(message,history):
    """Use recent user subjects for elliptical follow-ups, never assistant-generated facts."""
    previous=[t['text'] for t in history if t.get('role')=='user' and isinstance(t.get('text'),str) and not is_injection(t['text']) and scope(t['text'],[])!='out_of_scope']
    def elliptical(text):
        n=normalize(text)
        explicit_subject=bool(re.search(r'\b(soap|soaps|game|rewards|points|catalog)\b|الصابون|صابون|اللعبه|المصبنه|نقاط|مكافات',n))
        strong_followup=bool(re.search(r'^(and\b|what about\b|how about\b|which one\b|make it\b|وهل|وشو|وكيف|طيب|طب |وكمان|واذا|خليها|خليه)',n))
        pronoun=bool(re.search(r'\b(it|its|them|those|these|that one|same|her|him|another)\b|\b(منهم|نفسها|نفسه|هاد|هاي|هيك|الها|لها|له)\b',n))
        if re.search(r'^(peki|ya |それ|では|じゃあ| entä|entä|ja |miten sitten)|\b(bunu|onun|sitä|niitä|sama)\b',n):return True
        if explicit_subject and not (strong_followup or pronoun):return False
        if pronoun:return True
        return bool(re.search(r'^(and\b|what about\b|how about\b|how many\b|how long\b|why\b|which one\b|make it\b|can i\b|does it\b|is it\b|وهل|وشو|وكيف|طيب|طب |وكمان|واذا|ليش|قديش|ومين|خليها|خليه|ممكن كمان)|\b(it|them|those|these|that one|same)\b|\b(منهم|نفسها|نفسه|هاد|هاي|هيك)\b',n))
    if not previous or not elliptical(message):return message
    subjects=previous[-2:] if elliptical(previous[-1]) else previous[-1:]
    return ' '.join([*subjects,message])


def site_context(message,language,cfg):
    names=concepts(message)
    ids=['reward-rules','reward-balance-help'] if 'rewards' in names else ['gift-designer','catalog-list'] if 'gift' in names else ['catalog-list'] if 'products' in names else ['factory-progress'] if 'saving' in names else ['factory-overview']
    return [p for p in documents(language,cfg) if p.id in ids]


def preparing(language):
    return 'أحضّر إجابة عن سؤالك من نموذج الصابون…' if language=='ar' else 'Preparing an answer to your soap question…'


def model_unavailable(language,reason=None):
    if reason=='timeout':return 'تأخرت صياغة الرد. يمكنك المحاولة مجدداً.' if language=='ar' else 'The summary took too long. You can retry.'
    if reason and reason!='unavailable':return 'لم تكتمل صياغة جواب موثوق. يمكنك مراجعة المعلومات الموثقة المتاحة أو المحاولة مجدداً.' if language=='ar' else 'A reliable summary could not be completed. You can review the available documented information or retry.'
    return 'تعذّر الحصول على رد من النموذج المحلي حالياً. حاول مجدداً؛ هذا خلل اتصال بالمساعد وليس نقصاً في معلومات الصابون.' if language=='ar' else 'The local model could not respond right now. Please retry; this is a model connection issue, not missing soap knowledge.'


def refusal(language):
    return 'أنا مساعد مختص بالصابون ومنتجات نابلس وتجربة المصبنة ومكافآتها. أستطيع مساعدتك في هذه المواضيع فقط.' if language=='ar' else 'I can help only with soap, the Nablus collection, the soap-making game and its rewards. Please ask a question about those topics.'

def unknown(language):
    return 'لا أستطيع إعطاء جواب موثوق عن هذه التفاصيل. وضّح سؤالك أكثر أو اسأل الشركة إن كان يتعلق بمنتج محدد.' if language=='ar' else 'I cannot give a reliable answer to those details. Please clarify, or ask the company if this concerns a specific product.'


def greeting(language):
    return 'أهلاً، أنا زيتونة AI، رفيقتك في عالم صابون نابلس! اسألني عن الصابون النابلسي، المكونات، المنتجات، الهدايا أو الموقع. أستخدم نموذجاً محلياً مع المصادر المتاحة وأوضح أي معلومة غير مؤكدة.' if language=='ar' else 'Hello, I’m Zaytouna AI, your companion in Nablus soap! Ask me about Nabulsi soap, ingredients, products, gifts or the website. I use a local model with available references and explain when details are uncertain.'

def documents(language,cfg=None):
    cfg=cfg or store.config();settings=cfg['settings'];ar=language=='ar';docs=[]
    def add(ident,ar_title,en_title,ar_text,en_text,keywords='',url=None,allow_generation=True,topics=()):
        text=ar_text if ar else en_text
        topics=tuple(topics) or SOURCE_TOPICS.get(ident,('products',) if ident.startswith('product-') else ())
        # Bounded, overlapping passages keep retrieval and model context compact.
        words=text.split();chunks=[words[i:i+100] for i in range(0,len(words),80)] or [[]]
        for i,chunk in enumerate(chunks):docs.append(Passage(ident if len(chunks)==1 else f'{ident}:{i}',ar_title if ar else en_title,' '.join(chunk),keywords,url,allow_generation,topics))
    for filename in ('soap_faq.json','soap_handbook.json'):
        for item in json.loads((Path(__file__).parent/'knowledge'/filename).read_text(encoding='utf-8-sig')):
            add(item['id'],item['title_ar'],item['title_en'],item['content_ar'],item['content_en'],item['keywords'],item.get('url'),item.get('allow_generation',True),item.get('topics',()))
    for concern in skincare.CONCERNS:
        docs.append(Passage('skincare-'+concern['id'],concern['ar'] if ar else concern['en'],skincare.source_text(concern,language,cfg['products']),concern['ar']+' '+concern['en'],concern['sourceAr'] if ar else concern['sourceEn'],False,('skin_safety','products')))
    add('company-story','حكاية نابلس المعتمدة','Approved Nablus story',settings['storyLeadAr'],settings['storyLeadEn'],'history story heritage nablus حكاية نابلس تاريخ')
    add('factory-overview','المراحل السبع للمصبنة','The seven factory stages',
        'اختر من صنف واحد إلى ثلاثة أصناف. اجمع المكونات في السلة ثم الوعاء وحرّك الملعقة خمس دوائر. صبّ المزيج في المنطقة الذهبية وسوِّ السطح، ثم اتبع خطوط التقطيع. ضغطة واحدة على قطعة تختم الست كلها. ضغطة على القطعة بجانب البرج ترتب القطع المتبقية وتبدأ التجفيف التعليمي. خصّص التغليف واطوه، ثم احفظ النتيجة أو شاركها أو نزّلها. التجربة رقمية تعليمية وليست وصفة تصنيع.',
        'Choose one to three varieties. Gather ingredients in the basket and bowl, then stir five full circles. Pour into the gold zone and smooth the surface, then follow the cutting guides. Tap one bar to stamp all six. Tap the bar beside the tower to place all remaining pieces and begin educational drying. Customize and fold the package, then save, share or download the result. This is a digital educational experience, not a manufacturing recipe.', 'game play factory workshop seven مراحل لعبة مصبنة')
    add('factory-mixing','جمع المكونات والخلط','Ingredients and mixing',
        'زيت الزيتون هو القاعدة. اختيار صنف واحد أو صنفين أو ثلاثة كلها اختيارات مسموحة؛ لا يشترط اختيار ثلاثة. اضغط على المختار لإلغائه. اسحب المكونات إلى السلة ثم الوعاء. بعد إضافتها، حرّك الملعقة خمس دوائر كاملة داخل الوعاء؛ النقر وحده لا يخلط.',
        'Olive oil is the base. One, two and three varieties are all allowed; three is not required. Tap a selected variety to remove it. Drag the required ingredients into the basket, then the copper bowl. Once all are added, move the spoon through five full circles inside the bowl; clicking alone does not mix.', 'ingredients mixing stir circles flavor variety اختيار اصناف خلط دوائر')
    add('factory-pouring','الصب والتسوية','Pouring and smoothing',
        'اسحب الوعاء فوق القالب وثبته حتى يصل الامتلاء إلى المنطقة الذهبية بين 72% و86% ثم أفلته. اسحب أداة التسوية على كامل سطح القالب وعلى صفين.',
        'Drag and hold the bowl over the mold. Release when the fill is in the gold zone between 72% and 86%. Sweep the smoothing tool across the entire mold in two rows.', 'pouring mold smoothing gold صب قالب تسوية')
    add('factory-stamping','التقطيع والختم بضغطة واحدة','Cutting and one-press stamping',
        'اتبع خطوط القطع الثلاثة من أي طرف حتى الطرف الآخر. بعد اكتمال التقطيع، اختر ختم NABLUS أو غصن الزيتون أو حروفك. ضغطة واحدة على أي قطعة تختم القطع الست كلها؛ ويمكن سحب الختم إلى قطعة واحدة. لا يلزم ضغط مطوّل أو ختم كل قطعة بمفردها.',
        'Trace all three cutting guides from either end. After cutting, choose NABLUS, an olive branch or your initials. Tap any bar once to stamp all six, or drag the stamp onto one bar. No long press or repeated individual stamping is needed.', 'stamping cutting stamp initials one click ختم تقطيع ضغطة حروف')
    add('factory-drying','ترتيب القطع والتجفيف بضغطة واحدة','One-click placement and drying',
        'اضغط مرة واحدة على قطعة الصابون بجانب البرج لترتيب جميع القطع المتبقية تلقائياً، حتى لو كانت بعض القطع مرتبة من محاولة محفوظة. يبدأ مرور زمني تعليمي مدته 4.5 ثانية ثم تنتقل للتغليف. لا تحتاج سحب كل قطعة منفردة. زمن التجفيف في اللعبة لا يمثل زمن تجفيف الصابون الحقيقي.',
        'Tap the soap bar beside the tower once to place every remaining piece automatically, including a partially completed saved tower. A 4.5-second educational drying time then leads to wrapping. You do not need to drag each bar individually. Game drying time does not represent real soap curing time.', 'drying tower stack place one click تجفيف برج ترتيب ضغطة')
    add('factory-wrapping','تخصيص التغليف','Customize the wrapping',
        'اختر تغليف نابلس الأصلي أو التراثي أو العصري أو الفاخر، مع اللون والاسم. النقوش المتاحة زيتون أو بلاط أو سادة، والربطة كتان أو ذهبية أو دون ربطة. اسحب الصابونة إلى الورقة ثم اطوِ الأطراف الأربعة بالتتابع وأضف الملصق والربطة. يحتفظ التصميم المحفوظ باختياراتك.',
        'Choose Nablus original, traditional, modern or premium packaging, plus color and name. Available patterns are olive, tiles or plain; ribbon choices are linen, gold or none. Drag the soap into the paper, fold four flaps in order, then add the label and ribbon. Your saved creation keeps these choices.', 'wrapping packaging ribbon label color تغليف ملصق ربطة لون اسم')
    add('factory-progress','الاختيار والاستكمال والحفظ','Selection, progress and saving',
        'تظهر شاشة اختيار الأصناف أولاً عند فتح اللعبة. زر استكمل محاولتي السابقة يعيد التقدم المحفوظ؛ تعديل اختيارات محاولة جديدة لا يمسح السابقة حتى بدء الجديدة. يتوفر الإيقاف المؤقت والتلميح وإعادة المرحلة. تحفظ النتيجة في مجموعتك ويمكن مشاركتها أو تنزيلها كتصميم SVG.',
        'Variety selection appears first when you open the game. Continue my previous game restores progress; editing a new selection does not erase the previous run until you start the new one. Pause, hints and stage retry are available. Save the result to your collection, share it or download its SVG design.', 'saving download resume progress pause retry حفظ تنزيل استكمال تقدم اعادة')
    add('gift-designer','تصميم هدية من الوصف','A soap gift from a description',
        'افتح صمّم هديتك واكتب وصف الهدية وتفضيلات الشخص. يعرض المصمم تصوراً رقمياً مع ألوان وتغليف نباتي أو تراثي أو بسيط وبطاقة إهداء دون إلزامك بلعب المصبنة. الربطات ونقوش الزيتون والبلاط والسادة خيارات مرحلة التغليف في المصبنة، وليست أزراراً في مصمم الهدية المستقل. الحفظ ليس طلب تصنيع أو شراء.',
        'Open Design a gift and describe recipient preferences. The standalone designer creates a digital soap, palette, botanical/heritage/minimal wrapping and dedication without requiring the factory game. Ribbon and olive/tiles/plain pattern controls belong to the factory wrapping stage, not standalone gift-designer buttons. Saving is not a manufacturing order or purchase.', 'gift design present dedication هدية تصميم اهداء')
    add('gift-ideas','أفكار هدايا حسب الذوق','Preference-based soap gift ideas',
        'هذه أفكار رقمية وليست باقات تجارية جاهزة. اقترح صنفاً معروضاً حسب تفضيلات المستلم دون استنتاج فوائد أو قوة رائحة أو مكونات كاملة. لافندر لطابع زهري أو ليمون لطابع حمضي. إذا لم يظهر الصنف المطلوب، اذكر ذلك واقترح الموجود. في المصبنة اختر لون التغليف ونقشة زيتون أو بلاط أو سادة وربطة كتان أو ذهبية أو دون ربطة. لا توجد نقوش أخرى جاهزة ضمن هذه الخيارات. بطاقة الإهداء رسالة شخصية للمستلم. الأفكار خارج الخيارات مقترحات فقط وليست أزراراً متاحة.',
        'These are digital ideas, not ready-made commercial bundles. Suggest a listed variety by recipient preferences without inventing benefits, scent strength or formulas. Lavender inspires a floral theme; lemon a citrus theme. If a variety is absent, say so and suggest a listed alternative. Factory packaging offers a color, olive/tiles/plain patterns and linen/gold/no ribbon. Other patterns are not ready-made controls. A dedication addresses the recipient personally. Ideas outside these options are proposals, not available website buttons.',
        'personalized gift ideas recommend floral citrus dedication palette هدية شخصية لستي لامي لصاحبتي ريحة رائحة زهري حمضي اقترح',topics=('gift','products','wrapping'))
    state='مفعلة' if settings['rewardsEnabled'] else 'متوقفة'
    add('reward-rules','قواعد نقاط المكافآت الحالية','Current reward point rules',
        f"المكافآت {state}. عند تفعيلها، حفظ صابونة أو هدية يمنح {settings['pointsPerDesign']} نقطة مرة واحدة، والتقييم يمنح {settings['pointsPerReview']} نقطة مرة واحدة لكل منتج. تكلفة المكافأة التجريبية {settings['rewardCost']} نقطة. كود المكافأة للعرض ويحتاج اعتماد الشركة؛ لا يُعد خصماً تجارياً مؤكداً. لا تتكرر النقاط عند حفظ التصميم نفسه مجدداً.",
        f"Rewards are {'enabled' if settings['rewardsEnabled'] else 'paused'}. When enabled, saving a soap or gift earns {settings['pointsPerDesign']} points once; a review earns {settings['pointsPerReview']} points once per product. A prototype reward costs {settings['rewardCost']} points. The demonstration code requires company approval; it is not a confirmed commercial discount. Saving the same design again does not repeat the award.", 'rewards points earn redeem balance مكافاة نقاط رصيد استبدال')
    add('reward-balance-help','عرض رصيد مكافآتي','View my reward balance',
        'لمعرفة رصيدك الحالي افتح مكافآتي من رمز الهدية في الموقع. معدل نقاط الحفظ لا يساوي رصيدك المكتسب. لا تتيح مصادر المساعد الاطلاع على حسابك أو أرصدة زوار آخرين؛ لذلك لا يمكنه ذكر رصيد شخصي من هذه المصادر. الرصيد السابق محفوظ، وتغيير معدل نقاط الحفظ يؤثر على الحفظ القادم فقط.',
        'Open My rewards using the gift icon to see your current balance. The points-per-save rate is not your earned balance. The assistant sources do not contain your account or other visitors balances, so it cannot state a personal balance. Earlier balances are retained; changing the save rate affects future saves only.', 'my balance account current earned reward رصيدي حسابي الحالي مكافاتي')
    add('craft-vs-rewards','نقاط الصنعة تختلف عن المكافآت','Craft scores versus reward points',
        'نقاط الصنعة تقيس أداءك في المراحل السبع ووسام معلّم صناعة الصابون. هي منفصلة عن رصيد المكافآت، ولا تتحول تلقائياً إلى نقاط قابلة للاستبدال.',
        'Craft points measure seven-stage gameplay and the Master Soap Maker achievement. They are separate from reward balances and do not automatically become redeemable points.', 'rewards craft score points difference مكافاة صنعة نقاط فرق')
    active=[p for p in cfg['products'] if p['active']]
    add('catalog-list','الأصناف المتاحة في المجموعة','Available catalog varieties',
        'الأصناف المعروضة: '+'، '.join(p['ar'] for p in active)+'. يمكنك اختيار حتى ثلاثة أصناف للعبة. الظهور في المجموعة لا يؤكد المخزون أو الملاءمة الطبية. لا توجد قوائم مكونات كاملة أو أسعار أو قوة روائح مؤكدة؛ التوصيات حسب تفضيلاتك وأسماء الأصناف فقط.',
        'Displayed varieties: '+', '.join(p['en'] for p in active)+'. You may choose up to three for the game. A listing does not confirm stock or medical suitability. Full ingredient lists, prices and scent strength are unavailable; recommendations use your preferences and variety names only.', 'products catalog varieties recommend collection اصناف منتجات مجموعة اقترح')
    for p in active:
        add('product-'+p['id'],p['ar'],p['en'],f"صنف الصابون: {p['ar']}. "+(p.get('description') or 'لا يوجد وصف إضافي معتمد لهذا الصنف في الموقع.'),f"Soap variety: {p['en']}. "+(p.get('description') or 'No additional company-approved description is available for this variety.'),p['id']+' '+p['ar']+' '+p['en']+' '+p['family']+' '+' '.join(locale_concepts.PRODUCT_TERMS.get(p['id'],()))+' '+' '.join(translate(p['en'],code) for code in FOREIGN_LANGUAGES))
    return docs

def retrieve(message,language,cfg=None,limit=4):
    cfg=cfg or store.config()
    concerns=skincare.matched_concerns(message)
    if concerns:
        ids={'skincare-'+c['id'] for c in concerns}
        return [p for p in documents(language,cfg) if p.id in ids][:limit]
    docs=documents(language,cfg);query=tokens(message);query_concepts=concepts(message)
    if 'game' in query_concepts and not query_concepts&SPECIFIC_TOPICS:
        # A general "how do I play?" needs the complete current journey and
        # selection rules in every language, rather than a random single stage.
        ids=('factory-progress',) if 'saving' in query_concepts else ('factory-overview','factory-mixing')
        return [p for p in docs if p.id in ids][:limit]
    skin_qualifiers=set(query)&SKIN_QUALIFIERS if 'skin_safety' in query_concepts else set()
    required=query_concepts&{'skin_safety','ordering'} or query_concepts&SPECIFIC_TOPICS or ({'game'} if 'game' in query_concepts else set())
    # A localized or inflected catalog name must rank the same stable product
    # as its English name; UI translations never change the product ID.
    for product in cfg['products']:
        if product['active'] and mentions_product(message,product):query+=tokens(product['en']+' '+product['id'])
    first_clause=re.split(r'[?؟]|,\s+and\b',message,maxsplit=1,flags=re.I)[0]
    first_topics=concepts(first_clause)&SPECIFIC_TOPICS
    # A named product must not stand in for the property the question asks about.
    product_terms={term for p in cfg['products'] if p['active'] for term in tokens(p['ar']+' '+p['en']+' '+p['id'])}
    focus=set(query)-product_terms or set(query)
    # Canonicalize recognized synonyms (dry -> drying) without reinterpreting unknown terms.
    active_topics=required or query_concepts-{'soap'}
    focus=set().union(*({name for name in active_topics if any(tokens(alias)==[term] for alias in ALIASES[name])} or {term} for term in focus)) if focus else set()
    if not focus:focus=query_concepts-{'soap','products','game'}
    if normalize(message).strip(' !?.،؟') in {'soap','soaps','صابون','الصابون'}:return [d for d in docs if d.id=='soap-basics'][:limit]
    query+=list(query_concepts-{'soap'})
    streams=[tokens(d.title+' '+d.text+' '+d.keywords)+list(passage_topics(d)) for d in docs]
    counts=[Counter(words) for words in streams];avg=sum(map(len,streams))/max(1,len(docs));df=Counter(term for words in streams for term in set(words));scored=[]
    # Common words such as soap/Nablus alone must not manufacture evidence for an unknown question.
    meaningful=set(query)-{'soap','nablus','نابلس'}
    for d,tf,words in zip(docs,counts,streams):
        if is_injection(d.text):continue
        if not meaningful.intersection(tf):continue
        doc_concepts=passage_topics(d)
        if required and not required.intersection(doc_concepts):continue
        if not skin_qualifiers.issubset(tf):continue
        score=sum(math.log(1+(len(docs)-df[w]+.5)/(df[w]+.5))*tf[w]*2.2/(tf[w]+1.2*(.25+.75*len(words)/max(1,avg))) for w in set(query) if tf[w])
        precision=len(required.intersection(doc_concepts))/max(1,len(doc_concepts&SPECIFIC_TOPICS)) if required else 0
        coverage=len(required.intersection(doc_concepts))/len(required) if required else 0
        first_coverage=len(first_topics.intersection(doc_concepts))/len(first_topics) if first_topics else 0
        if score>0:scored.append((coverage,first_coverage,precision,score,d))
    scored.sort(key=lambda item:item[:4],reverse=True)
    return [d for _,_,_,_,d in scored[:limit]]

def source_data(passages):
    return [{'id':p.id,'number':i+1,'title':p.title,'excerpt':p.text,**({'url':p.url} if p.url else {})} for i,p in enumerate(passages)]

def extractive(passages,language,limit=1):
    return '\n\n'.join(f'{p.text} [{i+1}]' for i,p in enumerate(passages[:limit]))


def contradicts_selection(message,answer,passages):
    """Check the game's public permitted counts; never compose a replacement answer."""
    if not any(p.id in ('factory-overview','factory-mixing','catalog-list') for p in passages):return False
    q=normalize(message);a=normalize(answer).lstrip()
    permission=bool(re.search(r'can i|may i|بقدر|ممكن|seçebilir|voinko|選んでも|選べ',q))
    allowed_count=bool(re.search(r'\b(one|two|three|[123]|bir|iki|üç|yhden|yksi|kaksi|kolme)\b|صنفين|صنف واحد|صنفان|ثلاث|[123一二三]種類',q))
    wrong_maximum=re.search(r'ei enempää(?!\s+kuin\s+(?:kolme|3))|enintään (?:yksi|kaksi|[12])\b|en fazla (?:bir|iki|[12])\b|最大[12一二]種類',a)
    return permission and allowed_count and bool(re.match(r'^(no\b|لا[،,\s]|hayır\b|ei\b|いいえ)',a) or re.search(r'選べません|選ぶことはできません',a) or wrong_maximum)
