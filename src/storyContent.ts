export const storyDefaults = {
  storyVideoUrl: '',
  storyHeadlineAr: 'من زيتونة،\nتبدأ حكاية.',
  storyHeadlineEn: 'From an olive tree.\nA story lives on.',
  storyLeadAr: 'في نابلس، صار زيت الزيتون حرفة، وصارت الحرفة جزءاً من ذاكرة المدينة. تحمل شركة صابون نابلس هذه الحكاية إلى اليوم؛ من معرفة تتناقلها الأيدي، إلى قطعة ترافق تفاصيل حياتنا.',
  storyLeadEn: 'In Nablus, olive oil became a craft, and that craft became part of the city’s memory. Nablus Soap Company carries the story into the present: knowledge passed from hand to hand, made part of everyday life.',
  storyMissionAr: 'الحكاية لا تنتهي عند آخر سطر. اختر مكوناتك، جرّب مراحل الحرفة في المصبنة الافتراضية، وأضف لمسة تجعل القطعة تحمل شيئاً منك.',
  storyMissionEn: 'The story does not end on this page. Choose your ingredients, explore the craft in our virtual soap factory, and add a detail that makes the next bar your own.',
  projectInterviews: 0, projectTesters: 0, projectVideos: 0, projectCarousels: 0, projectStories: 0, projectInteractiveStories: 0,
  projectProductId: '', projectAudience: '', projectChallenge: '', projectEvidence: '', projectMetric: 'designs_saved', projectGoal: 15,
};

// Upgrade only the exact previous starter copy. Deliberate admin edits and all
// other settings remain intact, including existing balances and reward rules.
const previousStoryCopy={
 storyHeadlineAr:'من نابلس. من الزيتون.\nحكاية تعيش بين أيدينا.',
 storyHeadlineEn:'A city. An olive branch.\nA story carried forward.',
 storyLeadAr:'تبدأ حكاية شركة صابون نابلس من حرفة ارتبطت بزيت الزيتون وهوية المدينة. واليوم، تواصل الشركة تطوير منتجاتها وتغليفها مع الحفاظ على هذا الارتباط بالجذور.',
 storyLeadEn:'Nablus Soap Co. is rooted in the city’s traditional olive-oil soap craft. Today, it continues to develop its products and packaging while keeping that connection to its origins.',
 storyMissionAr:'نقرّبك من الحكاية، ونترك مساحة لاختياراتك. اكتشف المنتج، جرّب الحرفة افتراضياً، واجعل ذوقك جزءاً من الحوار حول ما يأتي بعده.',
 storyMissionEn:'Bring the story closer, and make room for your own choices. Meet the product, explore the craft virtually, and let your preferences become part of the conversation about what comes next.',
};
type StoryCopyKey=keyof typeof previousStoryCopy;
export function normalizeStorySettings<T extends Partial<Record<StoryCopyKey,string>>>(value:T):T{
 const updates=Object.fromEntries((Object.keys(previousStoryCopy) as StoryCopyKey[]).map(key=>[key,!value[key]?.trim()||value[key]===previousStoryCopy[key]?storyDefaults[key]:value[key]]));
 return {...value,...updates};
}
export const historySources={company:'https://nablussoap.ps/about/',companyAr:'https://nablussoap.ps/ar/about-ar/',heritage:'https://ich.unesco.org/en/RL/tradition-of-nabulsi-soap-making-in-palestine-02112'};
export const historyPeriods=[
 {id:'roots',dateAr:'الجذور',dateEn:'The roots',ar:'معرفة تحملها عائلة.',en:'Knowledge carried by a family.',bodyAr:'تروي الشركة أن خبرة عائلة طبيلة في صناعة الصابون تمتد لأكثر من أربعة قرون. وترتبط حكاية العائلة خصوصاً بمهارة تقطيع الصابون؛ حرفة يصف موقع الشركة صلتها باسم «الطبيلي».',bodyEn:'The company traces the Tbeleh family’s soap-making knowledge back more than four centuries. Its account gives a special place to the skill of cutting soap, linking the family name with the traditional cutter, the “Tubeili”.',source:'company'},
 {id:'1971',dateAr:'١٩٧١',dateEn:'1971',ar:'جذور قديمة. فصل جديد.',en:'Old roots. A new chapter.',bodyAr:'عام ١٩٧١، أسّس مجتبى عدنان طبيلة شركة نابلس لصناعة الصابون. حملت الشركة معها معرفة العائلة، وجعلت من تطوير المنتج امتداداً للحرفة التي انطلقت منها.',bodyEn:'In 1971, Mojtaba Adnan Tbeleh founded Nablus Soap Company. The company carried the family’s knowledge forward, developing its products while keeping its connection to the craft.',source:'company'},
 {id:'2024',dateAr:'٢٠٢٤',dateEn:'2024',ar:'حرفة فلسطينية. ذاكرة إنسانية.',en:'A Palestinian craft. A shared human story.',bodyAr:'أُدرج تقليد صناعة الصابون النابلسي في فلسطين على قائمة اليونسكو للتراث الثقافي غير المادي للبشرية عام ٢٠٢٤؛ اعتراف بحرفة تتناقلها العائلات والمجتمعات، وتبقى حيّة بالممارسة.',bodyEn:'In 2024, the tradition of Nabulsi soap making in Palestine was inscribed on UNESCO’s Representative List of the Intangible Cultural Heritage of Humanity: a living craft passed on within families and communities.',source:'heritage'},
 {id:'today',dateAr:'اليوم',dateEn:'Today',ar:'الحكاية مستمرة، واللمسة لك.',en:'The story continues. The next touch is yours.',bodyAr:'تواصل الشركة تقديم الصابون بأصناف وأشكال تغليف مختلفة. وهنا، تستطيع الاقتراب من الحرفة بطريقة أخرى: اكتشف المجموعة، ثم جرّب صنع صابونتك وتغليفها في تجربتنا الافتراضية.',bodyEn:'The company continues to present soap in different varieties and wrapping styles. Here, you can meet that craft in another way: explore the collection, then try making and wrapping your own bar in our virtual experience.',source:'company'},
] as const;
export const storyChapters = [
  {icon: 'map-pin', ar: 'مدينة تمنح الحرفة هويتها', en: 'A place that gives the craft its identity',
   bodyAr: 'ترتبط صناعة الصابون النابلسي بزيت الزيتون وبمدينة نابلس. تنطلق الشركة من هذه الهوية، وتحتفظ بها كجزء من طريقتها في تقديم المنتج والتواصل مع الناس.',
   bodyEn: 'Nabulsi soap-making connects olive oil with the identity of Nablus. The company carries that connection into the way it presents its products and shares their story.'},
  {icon: 'droplet', ar: 'زيت الزيتون في قلب الحكاية', en: 'Olive oil at the heart of the story',
   bodyAr: 'زيت الزيتون هو نقطة البداية في تعريف الشركة بصابونها. من هنا تنطلق تجربة الورشة: تعرّف إلى المكونات، ثم اكتشف كيف تتحوّل الفكرة إلى قطعة صابون في محاكاة تعليمية.',
   bodyEn: 'Olive oil is central to the company’s soap-making identity. It is also where our atelier begins: discover the ingredients, then explore how an idea takes shape in an educational simulation.'},
  {icon: 'package', ar: 'جذور ثابتة، وأشكال تتجدّد', en: 'The same roots, new expressions',
   bodyAr: 'تشمل خطوط الشركة الصابون الصلب والتقليدي، والصابون السائل، ومستحضرات التجميل. ويشمل التطوير تنويع المنتجات والتغليف للاقتراب من احتياجات الأسواق والعملاء.',
   bodyEn: 'The company’s range spans traditional and solid soaps, liquid soaps, and cosmetics. Product and packaging development creates new ways to respond to different customers and markets.'},
];
export const craftSteps = [
 ['feather','المكونات','Ingredients','ابدأ بزيت الزيتون واكتشف الإضافات التي تختارها.','Begin with olive oil and explore your chosen additions.'],
 ['refresh-cw','الخلط','Blending','قرّب المكونات من بعضها في مزيج افتراضي.','Bring your chosen ingredients together in a virtual blend.'],
 ['square','الصب والتشكيل','Molding','اختَر شكل القطعة وصُب فكرتك في قالبها.','Choose the shape and give your idea a form.'],
 ['scissors','التقطيع','Cutting','لوح واحد، وقطع تحمل طابعها الخاص.','One slab becomes individual bars with their own character.'],
 ['sun','التجفيف','Curing','خطوة تذكّرنا أن الحرفة تحتاج إلى وقت.','A reminder that the real craft takes time.'],
 ['gift','التغليف','Wrapping','أضِف اللون والختم والتغليف الذي يشبه ذوقك.','Finish with a color, a maker’s mark, and your own wrap.'],
] as const;
