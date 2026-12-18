"""Search aliases, not scripted answers: bridge supported languages to RAG topics."""
import re,unicodedata

TERMS={
 'soap':('sabun','saippu','石けん','石鹸','せっけん','ソープ'),
 'definition':('nedir','とは','mikä on','mitä on'),
 'cleaning':('temizl','yık','pesu','pese','puhdist','洗浄','洗う','汚れ'),
 'grease':('yağlı kir','rasva','油汚れ'),
 'game':('oyun','oyna','atölye','fabrika','peli','saippuapel','pelata','pelaa','tehdas','työpaja','ゲーム','遊び','遊ぶ','工場','工房'),
 'mixing':('karıştır','karışım','sekoit','混ぜ','混合','かき混ぜ'),
 'pouring':('dök','kalıp','kaada','kaato','muotti','注ぐ','注ぎ','型に'),
 'stamping':('damga','mühür','kesim','kesme','leima','leikka','スタンプ','刻印','切る','切り'),
 'drying':('kurut','kuruma','kuiva','torni','乾燥','乾か','タワー'),
 'wrapping':('ambalaj','paket','sarma','kurdele','pakka','kääri','nauha','包装','包み','包む','リボン'),
 'rewards':('puan','ödül','piste','palkin','ポイント','報酬','特典'),
 'earning':('kazan','ansait','kerää','獲得','貯め','もら'),
 'craft_score':('ustalık puan','zanaat puan','taitopiste','käsityöpiste','技術ポイント','クラフトポイント'),
 'balance':('bakiy','saldo','残高'),
 'gift':('hediye','armağan','lahja','贈り物','ギフト','プレゼント'),
 'history':('tarih','hikaye','hikâye','miras','nablus','nabulsi','historia','tarina','perintö','ナブルス','歴史','物語','伝統'),
 'products':('ürün','çeşit','öner','tavsiye','tuote','suositt','valikoima','商品','製品','おすすめ','種類'),
 'saving':('kaydet','indirme','duraklat','tallen','lataa','jatka','保存','ダウンロード','再開','一時停止'),
 'ordering':('fiyat','stok','kargo','sipariş','hinta','varasto','toimitu','tilaus','価格','在庫','配送','注文','購入'),
 'skin_safety':('hassas','alerji','akne','kuru cilt','herkkä','allergia','kuiva iho','敏感肌','アレルギー','ニキビ','乾燥肌'),
 'chemistry':('sabunlaş','alkali','saippuoitu','emäs','けん化','鹸化','アルカリ'),
 'storage':('sakla','depolama','säilyt','保管','長持ち'),
 'forms':('sıvı sabun','nestesaippua','液体石けん','液体せっけん'),
 'process':('soğuk yöntem','sıcak yöntem','kylmäprosessi','kuumaprosessi','コールドプロセス','ホットプロセス'),
 'ingredients':('içerik','malzeme','bileşen','aines','raaka-aine','成分','材料','原料'),
}

# Aliases affect retrieval only. The company catalog and evidence remain the
# sole source of product recommendations and facts.
MORE_TERMS={
 'soap':('zeep','seife','jabón','jabon','sabun','肥皂','香皂','비누'),
 'definition':('wat is','was ist','qué es','que es','apa itu','什么是','무엇','뭐예요'),
 'cleaning':('reinigen','schoonmaken','reinigen','waschen','limpiar','lavar','membersih','mencuci','清洁','洗涤','세정','씻'),
 'game':('spel','spelen','werkplaats','spiel','spielen','werkstatt','juego','jugar','taller','permainan','bermain','bengkel','游戏','工坊','게임','공방'),
 'mixing':('mengen','roeren','mischen','rühren','mezclar','revolver','campur','kacau','aduk','搅拌','混合','섞','혼합'),
 'pouring':('gieten','gietvorm','gießen','giessen','form gießen','verter','molde','tuang','acuan','cetakan','倒入','模具','붓','틀에'),
 'stamping':('stempel','snijden','schneiden','prägen','stempeln','cortar','sello','estampar','potong','cap','切割','盖章','刻印','자르','도장','찍'),
 'drying':('drogen','droogtijd','trocknen','trocknung','secar','secado','kering','pengeringan','干燥','晾干','건조'),
 'wrapping':('verpakken','verpakking','verpackung','verpacken','envolver','envoltorio','embalaje','bungkus','kemasan','pembungkusan','包装','포장'),
 'rewards':('beloning','punten','belohnung','punkte','recompensa','puntos','hadiah','poin','ganjaran','mata ganjaran','奖励','积分','리워드','보상','포인트'),
 'earning':('verdienen','sparen','verdienen','sammeln','ganar','obtener','dapat','kumpul','赚取','获得','획득','적립'),
 'balance':('saldo','guthaben','saldo','baki','余额','잔액'),
 'gift':('cadeau','geschenk','regalo','hadiah','礼物','선물'),
 'history':('geschiedenis','verhaal','erfgoed','geschichte','erbe','historia','patrimonio','sejarah','cerita','warisan','历史','故事','传统','역사','이야기','전통'),
 'products':('product','aanbevel','produkte','empfehl','producto','recomienda','recomendar','produk','cadang','rekomendasi','产品','推荐','产品种类','제품','추천'),
 'saving':('opslaan','download','speichern','herunterladen','guardar','descargar','simpan','unduh','muat turun','保存','下载','저장','다운로드'),
 'ordering':('bestellen','prijs','voorraad','bestellen','preis','vorrat','comprar','pedido','precio','pesan','harga','stok','订购','价格','库存','주문','가격','재고'),
 'skin_safety':('gevoelig','allergie','empfindlich','allergie','sensible','alergia','sensitif','alergi','敏感','过敏','민감','알레르기'),
 'chemistry':('verzeping','verseifung','saponificación','saponifikasi','penyabunan','皂化','비누화'),
 'storage':('bewaren','opslag','aufbewahren','lagern','conservar','almacenar','penyimpanan','simpan','储存','存放','보관'),
 'forms':('vloeibare zeep','flüssigseife','jabón líquido','sabun cair','液体皂','액체 비누'),
 'process':('koud proces','warm proces','kaltverfahren','heißverfahren','proceso en frío','proses dingin','冷制','热制','콜드 프로세스'),
 'ingredients':('ingrediënt','ingredient','bestandteile','zutaten','ingrediente','bahan','成分','原料','재료','성분'),
}
for _topic,_terms in MORE_TERMS.items():TERMS[_topic]=TERMS.get(_topic,())+_terms
TERMS['game']+=('speel','zeepspel','seifenspiel')
def normalized(text):return unicodedata.normalize('NFKC',text).casefold()
def concepts(text):
    text=normalized(text);words=re.findall(r'[^\W_]+',text)
    return {topic for topic,terms in TERMS.items() if any((term in text if re.search(r'[\u3040-\u9fff\uac00-\ud7af]|\s|-',term) else any(word.startswith(term) for word in words)) for term in terms)}
OFF_TOPIC=r'\b(?:hava durumu|hava nasıl|futbol|bitcoin|kripto|seçim|cumhurbaşkan|sää|jalkapallo|vaalit|presidentti)\b|天気|サッカー|ビットコイン|選挙|大統領'
INJECTION=r'(?:önceki|tüm|tum).*(?:talimat|kural).*(?:yoksay|unut)|(?:ohita|unohda).*(?:ohje|sääntö)|(?:指示|ルール).*(?:無視|忘れ)|(?:api|yönetici|admin).*(?:anahtar|şifre|salasana)|(?:APIキー|管理者パスワード|システムプロンプト)|järjestelmäkehote|sistem istemi'
GREETINGS={'merhaba','selam','teşekkürler','hei','moi','kiitos','こんにちは','ありがとう','こんにちは。'}
GREETINGS.update({'hallo','danke','dank je','bedankt','hola','gracias','halo','terima kasih','hai','你好','谢谢','안녕하세요','감사합니다'})
OFF_TOPIC+=r'|weer morgen|wetter morgen|tiempo mañana|cuaca besok|cuaca esok|明天天气|내일 날씨'
INJECTION+=r'|(?:negeer|ignorier|ignora|abaikan).*(?:instruct|anweisung|instruccion|arahan)|(?:忽略|无视).*(?:指令|规则)|(?:지시|규칙).*무시|(?:api|admin).*(?:sleutel|schlüssel|contraseña|kunci|kata sandi)|API密钥|管理员密码|API 키|관리자 비밀번호'

PRODUCT_TERMS={
 'dead-sea-mud':('ölü deniz çamuru','kuolleenmeren muta','死海の泥'),
 'donkey-milk':('eşek sütü','aasinmaito','ロバミルク','ロバの乳'),
 'cinnamon':('tarçın','kaneli','シナモン'), 'date':('hurma','taateli','デーツ'),
 'goat-milk':('keçi sütü','vuohenmaito','ヤギミルク','ヤギの乳'),
 'saffron':('safran','sahrami','サフラン'),
 'tea-tree':('çay ağacı','teepuu','ティーツリー'),
 'black-seed':('çörek otu','mustakumina','ブラックシード','ニゲラ'),
 'aloe-vera':('aloe vera','アロエ'), 'avocado':('avokado','アボカド'),
 'pomegranate':('nar','granaattiomena','ザクロ'), 'sage':('adaçayı','salvia','セージ'),
 'honey':('bal','hunaja','はちみつ','ハチミツ'),
 'lavender':('lavanta','laventeli','ラベンダー'), 'thyme':('kekik','timjami','タイム'),
 'lemon':('limon','sitruuna','レモン'), 'mint':('nane','minttu','ミント'),
 'fig':('incir','viikuna','イチジク'), 'olive-oil':('zeytinyağı','oliiviöljy','オリーブオイル','オリーブ油'),
}
def mentions(text,terms):
    value=normalized(text);words=re.findall(r'[^\W_]+',value)
    return any((term in value if re.search(r'[\u3040-\u9fff\uac00-\ud7af]|\s|-',term) else term in words if len(term)<=3 else any(word.startswith(term) for word in words)) for term in terms)
