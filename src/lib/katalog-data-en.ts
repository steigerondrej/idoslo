import type { KategorieId } from "./kategorie";

// English catalog of commonly bought items (D33). Same format as the Czech DATA in katalog.ts:
// Name|emoji|other forms and synonyms separated by commas
export const DATA_EN: Record<KategorieId, string> = {
  ovoce_zelenina: `
Apples|🍎|apple,green apples,red apples
Pears|🍐|pear
Bananas|🍌|banana
Oranges|🍊|orange,navel oranges
Mandarins|🍊|mandarin,clementines,clementine,tangerines,tangerine,satsumas,satsuma,cuties
Lemons|🍋|lemon
Limes|🍋|lime
Grapefruit|🍊|grapefruits
Grapes|🍇|grape,red grapes,green grapes,seedless grapes
Strawberries|🍓|strawberry
Raspberries|🫐|raspberry
Blueberries|🫐|blueberry
Blackberries|🫐|blackberry
Currants|🍇|currant,redcurrants,blackcurrants,red currants,black currants
Cherries|🍒|cherry,sweet cherries
Sour cherries|🍒|sour cherry,morello cherries
Cranberries|🫐|cranberry,fresh cranberries
Apricots|🍑|apricot
Peaches|🍑|peach
Nectarines|🍑|nectarine
Plums|🫐|plum
Watermelon|🍉|watermelons
Melon|🍈|melons,cantaloupe,honeydew,honeydew melon
Pineapple|🍍|pineapples
Mango|🥭|mangoes,mangos
Kiwi|🥝|kiwis,kiwi fruit,kiwifruit
Avocados|🥑|avocado
Pomegranate|🍎|pomegranates
Figs|🍈|fig,fresh figs
Dates|🌴|medjool dates,fresh dates
Coconut|🥥|coconuts
Tomatoes|🍅|tomato,cherry tomatoes,grape tomatoes,roma tomatoes,plum tomatoes
Cucumber|🥒|cucumbers,english cucumber
Bell peppers|🫑|bell pepper,peppers,red pepper,red peppers,green pepper,green peppers,yellow pepper,capsicum,sweet peppers
Chili peppers|🌶️|chili pepper,chili,chilli,chillies,chilies,jalapenos,jalapeno,hot peppers
Onions|🧅|onion,red onions,red onion,yellow onions,white onions,shallots,shallot
Spring onions|🧅|spring onion,green onions,green onion,scallions,scallion
Garlic|🧄|garlic bulb,garlic cloves
Leeks|🥬|leek
Potatoes|🥔|potato,new potatoes,baby potatoes,russet potatoes,spuds
Sweet potatoes|🍠|sweet potato,yams,yam
Carrots|🥕|carrot,baby carrots
Parsley root|🥕|parsley roots
Parsnips|🥕|parsnip
Celery|🥬|celery sticks,celeriac,celery root
Beetroot|🫜|beets,beet,beetroots
Radishes|🌸|radish
Kohlrabi|🥬|
Cabbage|🥬|white cabbage,red cabbage,green cabbage,savoy cabbage
Sauerkraut|🥬|sour cabbage
Napa cabbage|🥬|chinese cabbage,napa
Bok choy|🥬|pak choi,pak choy
Kale|🥬|curly kale,lacinato kale
Broccoli|🥦|broccolini
Cauliflower|🥦|
Brussels sprouts|🥬|brussel sprouts
Zucchini|🥒|zucchinis,courgette,courgettes
Eggplant|🍆|eggplants,aubergine,aubergines
Pumpkin|🎃|pumpkins,squash,butternut squash,hokkaido
Corn on the cob|🌽|corn,corn cob,sweet corn,fresh corn
Peas|🫛|fresh peas,sugar snap peas,snap peas,snow peas,mangetout
Green beans|🫛|green bean,string beans,french beans
Asparagus|🥬|green asparagus,white asparagus
Fennel|🥬|fennel bulb
Rhubarb|🥬|
Iceberg lettuce|🥬|iceberg
Lettuce|🥬|butter lettuce,head of lettuce,romaine,romaine lettuce,little gem,cos lettuce
Lamb's lettuce|🥬|lambs lettuce,mache,corn salad
Arugula|🥬|rocket,rucola
Baby spinach|🥬|spinach,fresh spinach
Salad mix|🥗|salad,mixed greens,mixed salad,salad greens,spring mix,bagged salad
Mushrooms|🍄|mushroom,button mushrooms,white mushrooms,cremini,chestnut mushrooms,portobello
Oyster mushrooms|🍄|oyster mushroom
Ginger|🫚|ginger root,fresh ginger
Fresh herbs|🌿|herbs
Basil|🌿|fresh basil
Parsley|🌿|flat leaf parsley,curly parsley,fresh parsley
Chives|🌿|
Cilantro|🌿|coriander,fresh coriander
Mint|🌿|fresh mint
Dill|🌿|fresh dill
Rosemary|🌿|fresh rosemary
Thyme|🌿|fresh thyme
Sprouts|🌱|bean sprouts,alfalfa sprouts,microgreens
`,
  pecivo: `
Bread rolls|🥖|bread roll,rolls,dinner rolls,crusty rolls
Bread|🍞|loaf,loaf of bread,rye bread,whole wheat bread,wholemeal bread,sourdough,white bread,brown bread
Sandwich bread|🍞|sliced bread,toast,toast bread,toasting bread
Baguette|🥖|baguettes,french bread
Kaiser rolls|🥯|kaiser roll
Buns|🥯|bun,hamburger buns,burger buns,hot dog buns,brioche buns
Multigrain rolls|🥖|multigrain roll,wholegrain rolls,seeded rolls
Croissants|🥐|croissant
Kolaches|🥧|kolache,kolach,danish,danishes
Sweet buns|🥐|sweet bun,sweet rolls
Milk rolls|🥐|milk roll,brioche rolls
Christmas bread|🍞|braided bread,challah,stollen
Easter bread|🍞|hot cross buns
Bundt cake|🧁|bundt,pound cake,marble cake,coffee cake
Donuts|🍩|donut,doughnut,doughnuts
Muffins|🧁|muffin,blueberry muffins
Bagels|🥯|bagel
English muffins|🥯|english muffin
Crumpets|🥯|crumpet
Scones|🥯|scone
Cinnamon rolls|🥐|cinnamon roll,cinnamon buns
Brioche|🍞|brioche loaf
Tortillas|🫓|tortilla,wraps,wrap,flour tortillas,corn tortillas
Pita|🫓|pita bread,pitas,flatbread,naan
Crispbread|🍘|crispbreads,knackebrot
Rice cakes|🍘|rice cake
Breadcrumbs|🍞|bread crumbs,panko
Croutons|🍞|crouton
Pizza dough|🍕|pizza base,pizza crust
Puff pastry|🥐|
Phyllo dough|🥐|filo,filo pastry,phyllo
Pie crust|🥧|pie crusts,pastry dough,shortcrust pastry
Pies|🥧|pie,apple pie,pumpkin pie
Ladyfingers|🍪|lady fingers,savoiardi,sponge fingers
Gingerbread|🍪|ginger bread,gingerbread cake
`,
  mlecne: `
Milk|🥛|whole milk,skim milk,skimmed milk,semi skimmed milk,low fat milk,long life milk,uht milk
Oat milk|🥛|oatmilk
Almond milk|🥛|
Plant milk|🥛|soy milk,soya milk,non dairy milk,plant based milk,rice milk,dairy free milk
Half and half|🥛|half n half
Chocolate milk|🥛|choc milk
Coffee creamer|🥛|creamer,coffee whitener,non dairy creamer
Kefir|🥛|
Acidophilus milk|🥛|acidophilus
Buttermilk|🥛|
Yogurt|🥣|yoghurt,yogurts,yoghurts,greek yogurt,greek yoghurt,plain yogurt,natural yogurt,fruit yogurt,vanilla yogurt
Skyr|🥣|icelandic yogurt
Quark|🥣|farmers cheese,curd cheese
Quark dessert|🍮|quark desserts
Pudding|🍮|puddings,pudding cups,custard
Cream|🥛|heavy cream,whipping cream,double cream,single cream,cooking cream,heavy whipping cream,light cream
Sour cream|🥛|soured cream
Crème fraîche|🥛|creme fraiche
Whipped cream|🥛|spray cream,squirty cream,whipped topping
Butter|🧈|salted butter,unsalted butter
Margarine|🧈|butter spread,baking spread,vegetable spread
Eggs|🥚|egg,dozen eggs,free range eggs,large eggs
Rice pudding|🍚|
Cream cheese|🧀|soft cheese,philly
`,
  maso: `
Chicken breasts|🍗|chicken breast,chicken fillets,chicken fillet,boneless chicken,chicken tenderloins
Chicken thighs|🍗|chicken thigh,chicken legs,chicken drumsticks,drumsticks
Chicken wings|🍗|wings,chicken wing
Whole chicken|🐔|chicken,roast chicken,rotisserie chicken
Turkey|🦃|turkey breast,turkey meat
Pork neck|🥩|pork collar,pork butt,boston butt
Pork shoulder|🥩|pork picnic
Pork chops|🥩|pork chop,pork loin,pork tenderloin,pork cutlets
Pork belly|🥓|
Pork|🥩|pork meat
Ribs|🥩|pork ribs,spare ribs,spareribs,baby back ribs,short ribs
Beef|🥩|beef roast,stewing beef,stew meat,braising steak,beef cheeks,brisket,chuck roast,pot roast
Steak|🥩|steaks,beef steak,sirloin,ribeye,rib eye,t bone,filet mignon,flank steak
Ground beef|🥩|minced beef,beef mince,hamburger meat,lean ground beef
Mince|🥩|minced meat,ground meat,ground pork,pork mince,ground turkey,turkey mince
Burgers|🍔|burger,burger patties,hamburger patties,beef patties
Meatballs|🥩|meatball
Veal|🥩|veal cutlets
Duck|🦆|duck breast,duck legs
Rabbit|🐇|
Lamb|🐑|lamb chops,leg of lamb,lamb mince,ground lamb
Sausages|🌭|sausage,bratwurst,brats,kielbasa,italian sausage,chorizo,breakfast sausage
Hot dogs|🌭|hot dog,frankfurters,franks,wieners,vienna sausages
Grilling sausages|🌭|bbq sausages,barbecue sausages
Bacon|🥓|streaky bacon,back bacon,bacon rashers,turkey bacon
Ham|🍖|sliced ham,deli ham,honey ham,cooked ham
Deli meat|🍖|lunch meat,lunchmeat,cold cuts,sliced turkey,deli turkey,roast beef slices
Prosciutto|🍖|parma ham,serrano ham,cured ham
Salami|🍖|salamis,pepperoni
Smoked sausage|🍖|smoked sausages
Head cheese|🍖|brawn
Pâté|🥫|pate,liver pate
Salmon|🐟|salmon fillet,salmon fillets,smoked salmon,lox
Cod|🐟|cod fillets,cod fillet,white fish,haddock,pollock
Trout|🐟|
Carp|🐟|
Tuna|🐟|canned tuna,tinned tuna,tuna steaks
Shrimp|🦐|shrimps,prawns,prawn
Seafood|🦑|seafood mix,mussels,squid,calamari,scallops,clams
Crab sticks|🦀|surimi,imitation crab
Sardines|🐟|sardine,anchovies
Fish sticks|🐟|fish fingers,fish stick,fish finger
`,
  syry: `
Cheese|🧀|cheeses,block of cheese
Edam|🧀|edam slices
Gouda|🧀|smoked gouda
Emmental|🧀|emmentaler,swiss cheese
Cheddar|🧀|cheddar cheese,sharp cheddar,mild cheddar,mature cheddar
Monterey Jack|🧀|monterey jack cheese,pepper jack,colby jack
Provolone|🧀|
Parmesan|🧀|parmigiano,parmigiano reggiano,grana padano,pecorino
Mozzarella|🧀|fresh mozzarella,burrata,mozarella
Blue cheese|🧀|gorgonzola,stilton,roquefort
Camembert|🧀|brie
Feta|🧀|feta cheese,white cheese
Halloumi|🧀|grilling cheese
Goat cheese|🧀|chevre,goats cheese
Cottage cheese|🧀|cottage
Ricotta|🧀|
Mascarpone|🧀|
Processed cheese|🧀|cheese spread,cheese triangles,american cheese,cheese slices,spreadable cheese
Shredded cheese|🧀|grated cheese,shredded cheddar,shredded mozzarella,mexican blend
String cheese|🧀|cheese strings,cheese sticks
Olomouc cheese|🧀|tvaruzky,olomoucke tvaruzky
Hummus|🫘|houmous,humus
Sandwich spread|🥪|sandwich spreads,spreads
Dips|🥣|dip,french onion dip,tzatziki,spinach dip
Guacamole|🥑|guac
Tofu|🫘|firm tofu,silken tofu,tempeh
Olives|🫒|olive,black olives,green olives,kalamata olives
Pesto|🌿|basil pesto,green pesto,red pesto
Deli salads|🥗|potato salad,coleslaw,macaroni salad,pasta salad,egg salad,chicken salad
Open sandwiches|🥪|canapes,sandwiches,sandwich
`,
  trvanlive: `
Pasta|🍝|spaghetti,penne,fusilli,macaroni,lasagne,lasagna,noodles,egg noodles,rice noodles,linguine,fettuccine,rigatoni,farfalle,tagliatelle
Mac and cheese|🍝|mac n cheese,macaroni and cheese,boxed mac and cheese
Rice|🍚|white rice,brown rice,jasmine rice,basmati rice,basmati,arborio,risotto rice,long grain rice,microwave rice
Couscous|🍚|cous cous
Bulgur|🍚|bulgur wheat,bulghur
Quinoa|🍚|
Millet|🍚|
Buckwheat|🍚|kasha
Oats|🥣|oatmeal,rolled oats,porridge oats,porridge,quick oats,steel cut oats,instant oatmeal
Muesli|🥣|musli
Granola|🥣|
Cereal|🥣|cereals,breakfast cereal,cornflakes,corn flakes,bran flakes
Pancake mix|🥞|pancake batter,waffle mix
Cake mix|🎂|brownie mix,muffin mix
Flour|🌾|all purpose flour,plain flour,self raising flour,self rising flour,bread flour,whole wheat flour,wholemeal flour
Cornstarch|🌾|corn starch,cornflour
Sugar|🍬|white sugar,granulated sugar,brown sugar,cane sugar,caster sugar,powdered sugar,icing sugar,confectioners sugar
Salt|🧂|sea salt,table salt,kosher salt
Black pepper|🧂|pepper,peppercorns,ground pepper,ground black pepper
Spices|🧂|spice,seasoning,paprika,cumin,caraway,marjoram,oregano,cinnamon,bay leaves,chili powder,garlic powder,onion powder,italian seasoning,curry powder,nutmeg,dried thyme
Yeast|🍞|dry yeast,active dry yeast,instant yeast,fresh yeast
Baking powder|🍞|baking soda,bicarbonate of soda,bicarb
Vanilla sugar|🍬|
Vanilla extract|🍬|vanilla,vanilla essence
Cocoa|🍫|cocoa powder,baking cocoa,cacao powder
Chocolate chips|🍫|choc chips,baking chocolate,chocolate morsels
Honey|🍯|
Maple syrup|🍁|syrup,pancake syrup
Jam|🍓|jams,jelly,preserves,marmalade,fruit spread,plum butter
Chocolate spread|🍫|nutella,hazelnut spread
Peanut butter|🥜|pb,crunchy peanut butter,smooth peanut butter
Cashew butter|🥜|almond butter,nut butter
Oil|🫗|vegetable oil,sunflower oil,canola oil,rapeseed oil,cooking oil,frying oil,sesame oil
Olive oil|🫒|extra virgin olive oil,evoo
Coconut oil|🥥|
Vinegar|🫗|balsamic vinegar,balsamic,white vinegar,apple cider vinegar,cider vinegar,red wine vinegar,rice vinegar
Ketchup|🥫|catsup,tomato ketchup
Mustard|🌭|dijon,dijon mustard,yellow mustard,wholegrain mustard
Mayonnaise|🥚|mayo,tartar sauce
Ranch|🥗|ranch dressing
Salad dressing|🥗|dressing,vinaigrette,caesar dressing,italian dressing,thousand island,blue cheese dressing
BBQ sauce|🥫|barbecue sauce,bbq
Hot sauce|🌶️|sriracha,tabasco,chili sauce,buffalo sauce
Worcestershire sauce|🥫|worcestershire,worcester sauce
Soy sauce|🥢|soya sauce,tamari
Salsa|🌶️|salsa verde,jarred salsa,pico de gallo
Curry paste|🥫|thai curry paste,red curry paste,green curry paste
Tahini|🫘|tahina
Tomato paste|🥫|tomato puree,passata,canned tomatoes,tinned tomatoes,crushed tomatoes,diced tomatoes,chopped tomatoes
Sun dried tomatoes|🍅|sundried tomatoes
Pasta sauce|🥫|tomato sauce,marinara,marinara sauce,spaghetti sauce,bolognese,bolognese sauce
Coconut milk|🥥|coconut cream,canned coconut milk
Stock|🍲|broth,stock cubes,bouillon,bouillon cubes,chicken stock,chicken broth,beef stock,beef broth,vegetable stock,vegetable broth
Gravy|🍲|gravy mix,gravy granules
Instant soup|🍜|soup,instant noodles,ramen,cup noodles,canned soup,packet soup,cup of soup
Legumes|🫘|pulses,dried beans
Lentils|🫘|lentil,red lentils,green lentils
Beans|🫘|canned beans,kidney beans,black beans,pinto beans,baked beans,cannellini beans,refried beans
Chickpeas|🫘|chickpea,garbanzo beans,garbanzos
Split peas|🫛|dried peas,yellow split peas
Canned corn|🌽|tinned corn,sweetcorn,corn can
Canned fruit|🍑|canned peaches,fruit cocktail,canned pineapple
Applesauce|🍎|apple sauce
Canned goods|🥫|canned food,tinned food,cans,tins
Taco shells|🌮|taco kit,taco seasoning,hard shells
Pickles|🥒|pickle,gherkins,gherkin,dill pickles,cornichons,pickled cucumbers
Nuts|🥜|nut,walnuts,hazelnuts,pecans,pistachios,mixed nuts
Almonds|🥜|almond
Cashews|🥜|cashew,cashew nuts
Peanuts|🥜|peanut,salted peanuts
Seeds|🌻|sunflower seeds,pumpkin seeds,chia seeds,chia,flaxseed,flax seeds,linseed,sesame seeds
Raisins|🍇|raisin,sultanas
Dried fruit|🍑|prunes,dried apricots,dried cranberries,dried mango,dried dates
Desiccated coconut|🥥|shredded coconut,coconut flakes
Gelatin|🍮|gelatine,jello
Coffee|☕|coffee beans,ground coffee,coffee pods,coffee capsules,espresso
Instant coffee|☕|
Tea|🍵|teas,tea bags,teabags,green tea,black tea,fruit tea,herbal tea,chamomile,earl grey,peppermint tea
Protein powder|🥤|whey,whey protein
`,
  sladkosti: `
Chocolate|🍫|chocolates,milk chocolate,dark chocolate,chocolate bar,chocolate bars
Candy|🍬|candies,sweets,lollipops,lollipop,hard candy
Gummy bears|🍬|gummy bear,gummies,gummy candy,gummy worms,jelly babies
Fruit snacks|🍬|fruit gummies
Marshmallows|🍬|marshmallow
Licorice|🍬|liquorice
Mints|🍬|breath mints,peppermints
Cookies|🍪|cookie,biscuits,biscuit,chocolate chip cookies
Wafers|🧇|wafer,wafer bars
Snack bars|🍫|granola bars,granola bar,cereal bars,protein bars,protein bar,energy bars
Chips|🥔|potato chips,crisps,crisp,chip
Tortilla chips|🌮|tortilla chip,nachos,corn chips
Cheese puffs|🧀|cheese curls
Pretzels|🥨|pretzel,pretzel sticks,salty sticks
Crackers|🍘|cracker,saltines
Popcorn|🍿|microwave popcorn,popcorn kernels
Snacks|🍿|snack,snack food
Trail mix|🥜|
Beef jerky|🥩|jerky
Ice cream cones|🍦|cones,waffle cones
Cake|🎂|cakes,birthday cake
Pastries|🍰|pastry,cream puffs,eclairs,eclair,cupcakes,cupcake
Brownies|🍫|brownie
Gingerbread cookies|🍪|gingerbread men,gingerbread biscuits
Marzipan|🍬|
Chewing gum|🫧|gum,bubble gum
Chocolate rice cakes|🍫|chocolate covered rice cakes
`,
  mrazene: `
Ice cream|🍦|icecream,ice cream tub,gelato,sorbet,frozen yogurt
Ice pops|🍦|popsicles,popsicle,ice lollies,ice lolly,freezer pops
Frozen vegetables|🧊|frozen veg,frozen peas,frozen mixed vegetables,frozen broccoli,frozen spinach,frozen corn
Frozen fruit|🧊|frozen berries,frozen strawberries,frozen raspberries,frozen mango
Fries|🍟|french fries,frozen fries,oven chips,croquettes,hash browns,tater tots,potato wedges
Frozen pizza|🍕|pizza,pizzas
Frozen meals|🍱|ready meals,tv dinners,frozen dinners,microwave meals,frozen lasagna
Frozen fish|🐟|frozen fish fillets,frozen shrimp,frozen prawns
Dumplings|🥟|dumpling,bread dumplings,potato dumplings,potstickers,gyoza
Pierogi|🥟|pierogies,perogies,ravioli,tortellini,gnocchi
Spring rolls|🥟|spring roll,egg rolls
Frozen chicken|🍗|frozen chicken breasts,chicken nuggets,nuggets,chicken tenders,popcorn chicken
Frozen waffles|🧇|waffles,toaster waffles
Garlic bread|🥖|garlic baguette
Edamame|🫛|
Ice|🧊|ice cubes,bag of ice
`,
  napoje: `
Water|💧|still water,sparkling water,mineral water,soda water,club soda,bottled water,seltzer,fizzy water
Juice|🧃|juices,apple juice,cranberry juice,grape juice
Orange juice|🧃|oj,fresh orange juice
Smoothie|🥤|smoothies
Lemonade|🥤|soda,sodas,soft drinks,fizzy drinks
Cola|🥤|coke,diet coke,coke zero,coca cola,pepsi,diet cola
Ginger ale|🥤|ginger beer
Cordial|🧃|fruit syrup,drink syrup,elderflower cordial
Iced tea|🧋|ice tea,iced teas
Iced coffee|🧋|cold brew
Hot chocolate|☕|hot cocoa,drinking chocolate
Coconut water|🥥|
Kombucha|🍵|
Sports drinks|🥤|sports drink,electrolyte drink,gatorade
Energy drinks|⚡|energy drink,red bull,redbull
Beer|🍺|beers,lager,ale,ipa,cans of beer,six pack,non alcoholic beer,alcohol free beer
Cider|🍺|hard cider
Wine|🍷|red wine,white wine,rose,rosé
Sparkling wine|🥂|prosecco,champagne,cava
Rum|🥃|
Vodka|🍸|
Gin|🍸|
Tequila|🥃|
Whisky|🥃|whiskey,bourbon,scotch
Brandy|🥃|plum brandy,slivovitz,schnapps
Tonic water|🥤|tonic
`,
  drogerie: `
Toilet paper|🧻|tp,toilet roll,toilet rolls,loo roll,bathroom tissue
Tissues|🤧|tissue,facial tissues,paper tissues,kleenex
Paper towels|🧻|paper towel,kitchen roll,kitchen towels,kitchen paper
Toothpaste|🪥|tooth paste
Toothbrush|🪥|toothbrushes,toothbrush heads
Dental floss|🪥|floss,interdental brushes,flossers
Mouthwash|🪥|mouth wash
Shampoo|🧴|
Dry shampoo|🧴|
Conditioner|🧴|hair conditioner
Shower gel|🧴|body wash
Soap|🧼|hand soap,bar soap,liquid soap,hand wash
Face wash|🧴|facial cleanser,cleanser
Deodorant|🧴|deo,antiperspirant
Lotion|🧴|body lotion,hand cream,face cream,moisturizer,moisturiser
Sunscreen|🧴|sun cream,suncream,sunblock,spf
Lip balm|💄|chapstick,lip salve
Razors|🪒|razor,razor blades,shaving cream,shaving foam,shaving gel
Cotton pads|🧴|cotton pad,cotton balls,cotton wool
Cotton buds|🧴|q tips,qtips,q-tips,cotton swabs
Makeup remover|🧴|micellar water,makeup wipes
Nail polish remover|💅|
Sanitary pads|🩲|pads,panty liners,pantyliners,maxi pads
Tampons|🩲|tampon
Diapers|👶|diaper,nappies,nappy,pull ups,pullups
Wet wipes|🧻|baby wipes,wipes
Baby food|👶|baby puree,baby pouches,baby cereal
Baby formula|🍼|formula,infant formula
Hairspray|🧴|hair spray,hair gel,hair wax,styling gel
Contact lens solution|👁️|lens solution,contact solution
`,
  domacnost: `
Dish soap|🧽|dishwashing liquid,washing up liquid,dish liquid,dish detergent
Dishwasher tablets|🧽|dishwasher pods,dishwasher tabs,dishwasher detergent,dishwasher salt,rinse aid
Laundry detergent|🧺|detergent,washing powder,laundry pods,laundry soap,washing liquid,laundry liquid
Fabric softener|🧺|softener,fabric conditioner,dryer sheets
Stain remover|🧺|
Bathroom cleaner|🧴|cleaner,bleach,toilet cleaner,toilet bowl cleaner,cleaning spray,all purpose cleaner,multi surface cleaner,toilet blocks
Glass cleaner|🪟|window cleaner,windex
Floor cleaner|🧹|
Sponges|🧽|sponge,scrub sponges,scourers,scouring pads,steel wool
Cloths|🧽|cloth,dish cloths,dishcloths,microfiber cloths,cleaning cloths,rags
Rubber gloves|🧤|gloves,cleaning gloves,dish gloves
Trash bags|🗑️|garbage bags,bin bags,bin liners,trash can liners,rubbish bags
Aluminum foil|🧻|aluminium foil,tin foil,foil
Plastic wrap|🧻|cling film,clingfilm,cling wrap,saran wrap
Baking paper|🧻|parchment paper,greaseproof paper,baking parchment
Bags|🛍️|ziploc bags,ziplock bags,ziploc,zip bags,sandwich bags,freezer bags,plastic bags,food bags
Napkins|🧻|napkin,paper napkins,serviettes
Paper plates|🍽️|paper cups,plastic cutlery,disposable plates
Coffee filters|☕|coffee filter
Batteries|🔋|battery,aa batteries,aaa batteries
Light bulbs|💡|light bulb,lightbulb,bulbs
Candles|🕯️|candle,tea lights,tealights
Matches|🔥|lighter,lighters
Charcoal|🔥|bbq charcoal
Air freshener|🌸|room spray
Dog food|🐶|dog kibble,dog treats,wet dog food
Cat food|🐱|cat kibble,cat treats,wet cat food
Cat litter|🐱|kitty litter,litter
`,
  lekarna: `
Paracetamol|💊|acetaminophen,tylenol,panadol
Ibuprofen|💊|advil,motrin,nurofen
Painkillers|💊|pain relief,pain killers,pain reliever,aspirin,headache pills
Cold and flu|💊|cold medicine,flu medicine,cold and flu tablets
Allergy tablets|💊|antihistamines,allergy medicine,allergy pills,hay fever tablets
Antacids|💊|heartburn tablets,indigestion tablets
Plasters|🩹|plaster,band aids,bandaids,band aid,bandages
First aid kit|🩹|first aid
Vitamins|💊|vitamin,multivitamin,multivitamins,vitamin c,vitamin d,magnesium,zinc,supplements,fish oil,omega 3
Probiotics|💊|probiotic
Melatonin|💊|sleep aid
Nasal spray|💧|nose spray,nasal drops,nose drops,decongestant
Eye drops|💧|
Throat lozenges|🍬|lozenges,cough drops,throat sweets,strepsils
Cough syrup|🧴|cough medicine,cough mixture
Rehydration salts|💊|oral rehydration salts,electrolytes
Thermometer|🌡️|
Hand sanitizer|🧴|hand sanitiser,sanitizer,disinfectant,rubbing alcohol
Antiseptic cream|🧴|antiseptic
Condoms|📦|condom
Pregnancy test|📦|pregnancy tests
`,
  ostatni: `
Flowers|💐|flower,bouquet,bunch of flowers
Gift|🎁|gifts,present,presents
Gift wrap|🎁|wrapping paper,gift bags
Greeting cards|💌|greeting card,birthday card,birthday cards
Balloons|🎈|balloon
Newspaper|📰|newspapers,magazine,magazines
Stamps|📮|postage stamps
`,
};
