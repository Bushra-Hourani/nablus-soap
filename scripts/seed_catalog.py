import json,re
from pathlib import Path
source=Path('src/catalog.ts').read_text(encoding='utf-8-sig')
products=[]
for index,values in enumerate(re.findall(r"\['([^']+)', '([^']+)', '([^']+)', '([^']+)', '([^']+)'\]",source)):
    ident,ar,en,family,color=values
    products.append(dict(id=ident,ar=ar,en=en,family=family,color=color,active=True,featured=ident in ['olive-oil','lavender','fig','mint'],description='',order=index))
settings=dict(titleAr='حكاية من نابلس.\nوصابونة تشبهك.',titleEn='Rooted in Nablus.\nMade personal.',bodyAr='من غصن الزيتون إلى راحة يديك. اكتشف الحكاية، جرّب الحرفة، وابتكر صابونتك الخاصة.',bodyEn='From the olive branch to the palm of your hand. Discover the story, explore the craft, and create a bar of your own.',pointsPerDesign=60,pointsPerReview=15,rewardCost=120,rewardLabel='NABLUS10',rewardsEnabled=True,assistantEnabled=True,storyAr='زيت الزيتون في قلب الحكاية. تأخذك هذه التجربة في رحلة افتراضية عبر الاختيار والخلط والصب والتقطيع والتجفيف والتغليف، لتقترب من حرفة ارتبطت بمدينة نابلس.',storyEn='Olive oil is at the heart of this story. This virtual experience takes you through choosing, blending, molding, cutting, curing and wrapping, bringing you closer to a craft connected with Nablus.')
Path('backend/seed.json').write_text(json.dumps(dict(products=products,settings=settings,campaigns=[dict(id='factory',name='Factory collection',productId='fig',active=True)]),ensure_ascii=False,indent=2),encoding='utf-8')
