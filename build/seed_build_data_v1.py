# ARCHIVED SEED: generated the v1.0 dataset on 2026-12-06. Do NOT run for updates.
# The source of truth is public/data/maha_msme_360_data.json; edit it and run scripts/build.py.
"""Builds the MAHA-MSME 360 dataset (JSON) from researched, source-tagged values.
Every record carries status (Verified/Corroborated/Estimated/Historical/Unverified/Unavailable),
period and source id. Nothing here is invented: where a value was not found it is null + Unavailable."""
import json, csv, os

RETRIEVED = "2026-12-06"
OUT = "/home/claude/build/out"
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- sources
S = [
 ("S01","Lok Sabha USQ 1883 (11.12.2025): MSMEs registered on Udyam+UAP, state/year-wise to 30.11.2025","Ministry of MSME","https://eparlib.sansad.in/bitstream/123456789/3017323/1/AU1883_goP9ZQ.pdf","Parliament answer","2025-12-11"),
 ("S02","Lok Sabha USQ 863 (07.12.2023): Functional MSMEs in Maharashtra, district-wise Udyam 01.07.2020-04.12.2023","Ministry of MSME","https://eparlib.nic.in/bitstream/123456789/2971731/1/AU863.pdf","Parliament answer","2023-12-07"),
 ("S03","Economic Survey of Maharashtra 2025-26 - Highlights (DES, Planning Dept, 05.03.2026)","Directorate of Economics & Statistics, GoM","https://cdnbbsr.s3waas.gov.in/s323af4b45f1e166141a790d1a3126e77a/uploads/2026/03/202603131321750637.pdf","State government","2026-03-05"),
 ("S04","Lok Sabha USQ 3006 (18.12.2025): RAMP scheme progress","Ministry of MSME","https://eparlib.sansad.in/bitstream/123456789/3018429/1/AU3006_9CY3n6.pdf","Parliament answer","2025-12-18"),
 ("S05","Maharashtra RAMP crosses 1.85 lakh beneficiaries (FPJ, 16.07.2026)","Free Press Journal","https://www.freepressjournal.in/business/maharashtra-ramp-crosses-185-lakh-beneficiaries-mssidc-eyes-bigger-push-for-msme-growth-and-exports","News (quotes MSSIDC)","2026-07-16"),
 ("S06","PIB: Cabinet approves RAMP, USD 808 mn / Rs 6,062.45 cr (30.03.2022)","PIB","https://pib.gov.in/PressReleasePage.aspx?PRID=1811360","Central government","2022-03-30"),
 ("S07","MSME classification revision S.O. 1364(E), 21.03.2025, effective 01.04.2025 (summary)","GJEPC / Ministry of MSME notification","https://www.gjepc.org/msme-defination.php","Notification summary","2025-03-21"),
 ("S08","Lok Sabha USQ 3086 (07.08.2025): State-wise SC/ST/OBC/women MSMEs and employment on Udyam+UAP to 31.07.2025","Ministry of MSME","https://eparlib.sansad.in/bitstream/123456789/2994832/1/AU3086_EwycRD.pdf","Parliament answer","2025-08-07"),
 ("S09","Lok Sabha USQ 4123 (17.03.2026): Exports from Maharashtra","Department of Commerce","https://www.commerce.gov.in/wp-content/uploads/2026/03/LSUSQ4123-2.pdf","Parliament answer","2026-03-17"),
 ("S10","Lok Sabha USQ 1410 (09.12.2025): Maharashtra exports INR, five years","Department of Commerce","https://www.commerce.gov.in/wp-content/uploads/2026/02/USQ-1410-PDF.pdf","Parliament answer","2025-12-09"),
 ("S11","PRS: Maharashtra Budget Analysis 2026-27 (30.03.2026)","PRS Legislative Research","https://prsindia.org/budgets/states/maharashtra-budget-analysis-2026-27","Research organisation","2026-03-30"),
 ("S12","Lok Sabha USQ 1052 (05.02.2026): MSME schemes & concessional credit in Maharashtra","Ministry of MSME","https://eparlib.sansad.in/bitstream/123456789/3020283/1/AU1052_ESNCxx.pdf","Parliament answer","2026-02-05"),
 ("S13","ICAI MSME & Startup Committee: Maharashtra State MSME Policy note (June 2026) citing MIISP 2025","ICAI","https://startup.icai.org/wp-content/uploads/2026/06/Maharashtra-State-MSME-Policy-6-2026.pdf","Professional body","2026-06-01"),
 ("S14","PwC Tax Insights 06.01.2026: GoM notifies Industries, Investment & Services Policy 2025","PwC India","https://www.pwc.in/assets/pdfs/news-alert/tax-insights/2026/pwc-india-tax-insights-6-january-2026-government-of-maharashtra-notifies-the-industries-investment-and-services-policy-2025.pdf","Consultancy summary","2026-01-06"),
 ("S15","FPJ: II&S Policy 2025 targets Rs 70.5 lakh cr investment, 50 lakh jobs; Invest Maharashtra Rs 3,000 cr","Free Press Journal","https://www.freepressjournal.in/amp/mumbai/maharashtra-unveils-ambitious-iis-policy-2025-to-become-indias-first-trillion-dollar-economy-by-2030","News","2025-12-31"),
 ("S16","Maharashtra restructures Directorate of Industries into 3 commissionerates (27.07.2026)","NewKerala / IANS (fetch blocked; search snippet)","https://www.newkerala.com/news/a/maharashtra-govt-restructures-state-industry-sector-322.htm","News","2026-07-27"),
 ("S17","The Secretariat: Prerna Deshbhratar posted Commissioner MSME & MD MSSIDC; Vikas Pansare to Tourism","The Secretariat","https://thesecretariat.in/article/maharashtra-government-transfers-three-ias-officers-shaila-a-appointed-textile-secretary","News","2026-07-28"),
 ("S18","Indian Masterminds: Manisha Mhaiskar appointed Maharashtra Chief Secretary (30.11.2026)","Indian Masterminds","https://indianmasterminds.com/news/manisha-mhaiskar-appointed-maharashtra-second-woman-chief-secretary-254495/","News","2026-11-30"),
 ("S19","The Secretariat: June 2026 IAS reshuffle (Kushwah to MIDC CEO; Velrasu to Forest)","The Secretariat","https://thesecretariat.in/article/maharashtra-govt-announces-major-ias-reshuffle-senior-officers-assigned-key-positions","News (reproduces order)","2026-06-16"),
 ("S20","Northblock Southblock: Balkawade appointed Development Commissioner (Industries), June 2026","Northblock Southblock","https://www.northblocksouthblock.com/?p=56629","News","2026-06-17"),
 ("S21","Scroll: Sunetra Pawar gets excise, sports; Fadnavis takes Finance & Planning (31.01.2026)","Scroll","https://scroll.in/latest/1090406/scroll_in","News","2026-01-31"),
 ("S22","Wikipedia: Ministry of Industries (Maharashtra) / Uday Samant","Wikipedia","https://en.wikipedia.org/wiki/Ministry_of_Industries_(Maharashtra)","Secondary reference","2026-12-06"),
 ("S23","MIDC: About MIDC / Board composition page","MIDC","https://www.midcindia.org/en/?p=1575","State corporation","2026-12-06"),
 ("S24","Maharashtra ODOP Booklet (Directorate of Industries, Export Division) 2022","Directorate of Industries via EPCH","https://epch.in/sites/default/files/policies/MH-ODOP-Policy2022.pdf","State government","2022-01-01"),
 ("S25","Lok Sabha USQ 2479 (10.08.2026): District & sector-wise Udyam details (FY2021-22, FY2022-23)","Ministry of MSME (Udyam portal)","https://www.udyamregistration.gov.in/docs/RSQ_2479_10082026.pdf","Parliament answer","2026-08-10"),
 ("S26","The Mainstream: Maharashtra credit guarantees (CGTMSE) 2022-23 to 2024-25, citing Parliament","The Mainstream","https://themainstream.co.in/?p=112907","News citing Parliament","2025-12-01"),
 ("S27","Rajya Sabha / Lok Sabha: PMEGP Maharashtra FY2021-22 to FY2025-26 (in AU3086 reply)","Ministry of MSME","https://eparlib.sansad.in/bitstream/123456789/2994832/1/AU3086_EwycRD.pdf","Parliament answer","2025-08-07"),
 ("S28","Deccan Chronicle: Economic Survey projects 7.9% growth; inter-state per capita income 2024-25","Deccan Chronicle","https://www.deccanchronicle.com/nation/economic-survey-projects-79-growth-for-maharashtra-1941759","News citing Economic Survey","2026-03-05"),
 ("S29","ThePrint: RBI Handbook 2024-25 state exports (Telangana, Gujarat, Maharashtra trends)","ThePrint","https://theprint.in/economy/south-rising-west-slipping-indias-export-map-is-being-redrawn-shows-rbi-data/2804850","News citing RBI","2025-12-18"),
 ("S30","India Sea Trade News: NIRYAT state-wise FY25 exports (TN, Karnataka, UP)","India Sea Trade News","https://indiaseatradenews.com/?p=116418","News citing NIRYAT","2025-08-01"),
 ("S31","Business Standard: Gujarat top exporting state FY25 Rs 9.83 lakh cr (FIEO)","Business Standard","https://www.business-standard.com/economy/news/gujarat-remains-top-exporting-state-in-fy25-with-9-83-trn-exports-fieo-125080501577_1.html","News citing FIEO","2025-08-05"),
 ("S32","IBEF MSME Infographic Feb 2026 (state shares of Udyam+UAP)","IBEF","https://www.ibef.org/uploads/industry/Infrographics/large/MSME-Infographic-February-2026.pdf","Trust (secondary)","2026-02-27"),
 ("S33","KNN India: Maharashtra Budget announces MSME Commissionerate (09.03.2026)","KNN India","https://knnindia.co.in/news/newsdetails/msme/maharashtra-budget-announces-new-msme-commissionerate-to-boost-enterprise-support","News","2026-03-09"),
 ("S34","India TV: Budget 2026-27 highlights (MSME centres in every district, Invest Maharashtra digital platform)","India TV","https://www.indiatvnews.com/business/news/maharashtra-budget-2026-live-cm-devendra-fadnavis-led-mahayuti-government-ladki-bahin-scheme-check-key-details-2026-03-06-1032802","News","2026-03-06"),
 ("S35","FPJ: Budget 2026-27 - Rs 1,061 cr for industry, MSME & employment (headline)","Free Press Journal","https://www.freepressjournal.in/mumbai/maharashtra-cm-devendra-fadnavis-announces-state-budget-with-1061-crore-for-industry-msme-employment-expansion","News","2026-03-07"),
 ("S36","Deccan Chronicle: Department-wise annual plan outlay 2026-27 Rs 2,08,886 cr","Deccan Chronicle","https://www.deccanchronicle.com/nation/bjp-corners-largest-share-of-maharashtra-budget-allocations-1942196","News","2026-03-08"),
 ("S37","SLBC Maharashtra minutes (Bank of Maharashtra, convenor) - CD ratio 97%, Gadchiroli 35%","SLBC Maharashtra","https://bankofmaharashtra.in/writereaddata/documentlibrary/be65d9d4-3541-4571-b5c6-423994ac8a82.pdf","Bank (SLBC)","2025-01-01"),
 ("S38","Rajya Sabha USQ (03.02.2025): PMEGP budget allocation & utilisation FY22-FY25","Ministry of MSME","https://rsdebate.nic.in/bitstream/123456789/758105/1/PQ_267_03022025_U107_p356_p358.pdf","Parliament answer","2025-02-03"),
 ("S39","Swarajya: MSME Samadhaan pending amount Rs 31,039.28 cr (Dec 2025)","Swarajya","https://swarajyamag.com/amp/story/economy/beyond-gem-portal-why-msmes-are-still-waiting-for-their-money-from-government-buyers","News","2026-01-10"),
 ("S40","MIDC Plug & Play page: sheds/galas allotted; greenfield areas Dighi-Mangaon, Khalapur","MIDC","https://www.midcindia.org/?p=2044","State corporation","2026-12-06"),
 ("S41","Hitavada: MIDC CEO Kushwah interacts with Nagpur industry associations (03.09.2026)","The Hitavada","https://www.thehitavada.com//Encyc/2026/9/3/midc-ceo-deependra-sing-kushwah-interacts-with-industry-associations.html","News","2026-09-03"),
 ("S42","Hitavada: MIISP 2025 session at VIA - S S Muddamwar, Joint Director of Industries (26.01.2026)","The Hitavada","https://www.thehitavada.com/Encyc/2026/1/26/miisp-2025-to-drive-inclusive-and-sustainable-growth-s-s-muddamwar.html","News","2026-01-26"),
 ("S43","Lok Sabha USQ 3012 (2025): PMEGP Maharashtra 5-year rural/urban units","Ministry of MSME","https://eparlib.sansad.in/bitstream/123456789/2994758/1/AU3012_1qOTvw.pdf","Parliament answer","2025-08-07"),
 ("S44","Newsbytes: April 2026 reshuffle - Varsha Thakur Ghuge Joint CEO MIDC","NewsBytes","https://www.newsbytesapp.com/news/india/maharashtra-transfers-25-ias-officers-in-statewide-administrative-reshuffle/tldr","News","2026-04-02"),
 ("S45","PIB/DPIIT: ODOP-Districts as Export Hubs - products identified in all 36 Maharashtra districts","PIB","https://pib.gov.in/PressReleasePage.aspx?PRID=1897408","Central government","2023-02-08"),
 ("S46","Datameet-derived district boundaries (udit-001/india-maps-data, 2011 base + Palghar)","GitHub open data","https://github.com/udit-001/india-maps-data","Open data","2026-12-06"),
 ("S47","IIM/ASSOCHAM: Vikas Pansare at MahaMSMErashtra Summit (10.06.2026)","Business News This Week","https://businessnewsthisweek.com/?p=424852","News","2026-06-10"),
 ("S48","Prior Claude research report (2025) - 'Maharashtra's MSME Powerhouse'","Prior report (this conversation)","","Audited document","2025-01-01"),
]
sources = [dict(id=a,title=b,org=c,url=d,type=e,published=f,retrieved=RETRIEVED) for a,b,c,d,e,f in S]

# ---------------------------------------------------------------- divisions / districts
DIV = {
 "Konkan":["Mumbai City","Mumbai Suburban","Thane","Palghar","Raigad","Ratnagiri","Sindhudurg"],
 "Pune":["Pune","Satara","Sangli","Solapur","Kolhapur"],
 "Nashik":["Nashik","Dhule","Nandurbar","Jalgaon","Ahilyanagar"],
 "Chhatrapati Sambhajinagar":["Chhatrapati Sambhajinagar","Jalna","Beed","Dharashiv","Latur","Nanded","Parbhani","Hingoli"],
 "Amravati":["Amravati","Akola","Washim","Buldhana","Yavatmal"],
 "Nagpur":["Nagpur","Wardha","Bhandara","Gondia","Chandrapur","Gadchiroli"],
}
ALIAS = {"Ahilyanagar":["Ahmednagar"],"Chhatrapati Sambhajinagar":["Aurangabad"],"Dharashiv":["Osmanabad"],
         "Mumbai City":["Mumbai"],"Buldhana":["Buldana"],"Gondia":["Gondiya"],"Beed":["Bid"]}
MAPNAME = {"Ahilyanagar":"Ahmednagar","Chhatrapati Sambhajinagar":"Aurangabad","Dharashiv":"Osmanabad",
           "Mumbai City":"Mumbai","Mumbai Suburban":"Mumbai"}
# S02 district rows: micro, small, medium, total (01.07.2020-04.12.2023, Udyam portal only)
U23 = {
"Ahilyanagar":(132707,2182,143,135032),"Akola":(38172,784,82,39038),"Amravati":(55248,947,64,56259),
"Chhatrapati Sambhajinagar":(149029,2381,261,151671),"Beed":(50045,667,51,50763),"Bhandara":(23027,246,13,23286),
"Buldhana":(46903,703,56,47662),"Chandrapur":(33740,649,64,34453),"Dhule":(32353,660,60,33073),
"Gadchiroli":(12422,191,7,12620),"Gondia":(24191,540,26,24757),"Hingoli":(17368,292,17,17677),
"Jalgaon":(83828,1612,102,85542),"Jalna":(48349,639,85,49073),"Kolhapur":(147356,3173,297,150826),
"Latur":(51401,869,101,52371),"Mumbai City":(232620,15045,2754,250419),"Mumbai Suburban":(277189,9734,1466,288389),
"Nagpur":(157865,4407,518,162790),"Nanded":(56109,906,62,57077),"Nandurbar":(16709,314,17,17040),
"Nashik":(176578,4118,347,181043),"Dharashiv":(39754,333,15,40102),"Palghar":(117629,2177,163,119969),
"Parbhani":(31881,424,33,32338),"Pune":(544193,13180,1426,558799),"Raigad":(122548,2047,193,124788),
"Ratnagiri":(46582,378,17,46977),"Sangli":(85891,1541,119,87551),"Satara":(93296,1097,68,94461),
"Sindhudurg":(26355,192,2,26549),"Solapur":(128779,1741,130,130650),"Thane":(389289,10100,963,400352),
"Wardha":(30079,408,84,30571),"Washim":(17770,283,28,18081),"Yavatmal":(36638,600,58,37296)}
# S25 FY2022-23 new registrations (micro,small,medium,total,mfg,services,trading) - only rows retrieved
F23 = {"Pune":(176953,1948,140,179041,33930,62360,82751),"Thane":(121994,1491,83,123568,23570,50046,49952),
"Mumbai Suburban":(83154,1293,108,84555,17601,34962,31992),"Mumbai City":(74351,2225,252,76828,16960,29343,30525),
"Nagpur":(50807,672,39,51518,10406,16426,24686),"Ahilyanagar":(43648,556,13,44217,8824,12063,23330)}
# S24 ODOP booklet
ODOP = {
"Mumbai City":"Gems and Jewellery; Leather","Mumbai Suburban":"Gems and Jewellery",
"Thane":"Imitation Jewellery; Garment and textile; Engineering; Chemical",
"Palghar":"Dahanu Gholvad Chikoo; Warli painting; Fisheries and Marine Products",
"Raigad":"Iron and Steel; Fish and Fish processing; Chemical; White Onion",
"Ratnagiri":"Ratnagiri Alphonso Mango; Vengurla Cashew; Fisheries; Ratnagiri Kokum; Mango processing; Cashew processing",
"Sindhudurg":"Sindhudurg Kokum; Devgad Alphonso Mango; Vengurla Cashew; Mango processing; Coir pith and Coir yarn; Fisheries; Cashew processing",
"Pune":"Automobile (2,3,4 Wheeler); Auto components; Electricals and Electronics; Engineering; IT and ITES; Purandar Fig; Pharmaceutical",
"Satara":"Waghya Ghevda; Ghongadi (Blanket); Strawberry; Turmeric; Ginger; Kandi Pedha",
"Sangli":"Raisins; Grapes; Turmeric; Readymade Garments; Starch; Pump Spares; Food Processing",
"Kolhapur":"Kolhapur Jaggery; Kolhapuri Chappal; Engineering; Textile; Silver Ornament",
"Solapur":"Solapur Chaddar; Solapur Terry Towel; Pomegranate; Mangalwedha Jowar; Chemical; Engineering",
"Nashik":"Nashik Valley Wine; Nashik Grapes; Raisin; Paithani Sarees and Fabrics; Lasalgaon Onion; Electrical components; Automobile; Pharmaceutical",
"Jalgaon":"Plastic (PVC pipes); Gold ornaments; Jalgaon Banana; Banana products; Jalgaon Bharit Brinjal",
"Ahilyanagar":"Pomegranate; Dairy Products; Sugar; Jaggery and By-products",
"Dhule":"De-Oil cake; Cotton seed Oil; Textile","Nandurbar":"Sugar; Textile; Chilli powder and masala; Navapur Tur Dal",
"Chhatrapati Sambhajinagar":"Paithani Sarees and Fabrics; Marathwada Kesar Mango; Himroo shawl; Auto components; Maize",
"Beed":"Beed Custard Apple; Cotton; Cotton seed Oil","Jalna":"Jalna Sweet Orange; TMT Steel Bars; Onion seed processing",
"Dharashiv":"Khawa (Khoya); Gram; Grapes","Nanded":"Soyabean and Soyabean products; Turmeric; Banana",
"Latur":"Soyabean and Soyabean products; Pulses; Banjara ornaments","Hingoli":"Turmeric",
"Parbhani":"Gram (Harbhara); Sugarcane; Cotton; Sorghum; Jaggery",
"Nagpur":"Nagpur Orange; Karvath Kati Sarees & Fabrics; Bhiwapur Chilli; Cotton & processing; Agarbatti",
"Wardha":"Waigaon Turmeric; Cotton ginning and pressing; Pulses","Gondia":"Rice; Bamboo article","Bhandara":"Rice",
"Chandrapur":"Bamboo; Bamboo article","Gadchiroli":"Bamboo; Bamboo article",
"Amravati":"Orange; Cotton and Cotton seed oil","Yavatmal":"Cotton ginning and pressing; Dolomite and Limestone",
"Akola":"Cotton ginning and pressing; Pulses","Buldhana":"Cotton ginning and pressing","Washim":"Soyabean products"}

# ---------------------------------------------------------------- industrial estates (analyst reference)
EST = [
 ("TTC Industrial Area","Thane","Konkan","Chemicals, engineering, IT/ITES parks (Navi Mumbai)"),
 ("Wagle Industrial Estate","Thane","Konkan","First MIDC estate (1962); mixed engineering, now largely commercial/IT"),
 ("Taloja","Raigad","Konkan","Chemicals, pharma, engineering"),
 ("Patalganga","Raigad","Konkan","Chemicals, petrochemicals"),
 ("Ambernath","Thane","Konkan","Chemicals, engineering"),
 ("Dombivli","Thane","Konkan","Specialty chemicals, dyes & intermediates"),
 ("Bhiwandi","Thane","Konkan","Powerlooms, warehousing & logistics (largely non-MIDC)"),
 ("Tarapur","Palghar","Konkan","Bulk drugs/pharma, chemicals, steel, textiles"),
 ("Vasai-Virar","Palghar","Konkan","Small engineering & job-work units (municipal/private estates)"),
 ("Chakan","Pune","Pune","Automotive OEMs & auto components"),
 ("Ranjangaon","Pune","Pune","Automotive, consumer durables, food"),
 ("Talegaon","Pune","Pune","Automotive, electronics, engineering"),
 ("Pimpri-Chinchwad","Pune","Pune","Engineering, auto & auto components"),
 ("Shirwal","Satara","Pune","Engineering, food processing"),
 ("Shiroli","Kolhapur","Pune","Foundry, engineering, auto components"),
 ("Gokul Shirgaon","Kolhapur","Pune","Foundry, engineering"),
 ("Ichalkaranji","Kolhapur","Pune","Powerloom textiles"),
 ("Shendra-Bidkin & AURIC","Chhatrapati Sambhajinagar","Chhatrapati Sambhajinagar","DMIC smart industrial city; auto, EV, food, pharma"),
 ("Waluj","Chhatrapati Sambhajinagar","Chhatrapati Sambhajinagar","Auto components, engineering; MSME Extension Centre operational (S12)"),
 ("Chikalthana","Chhatrapati Sambhajinagar","Chhatrapati Sambhajinagar","Pharma, engineering, breweries"),
 ("Sinnar","Nashik","Nashik","Engineering, auto components"),
 ("Ambad","Nashik","Nashik","Engineering, electricals, auto components"),
 ("Satpur","Nashik","Nashik","Engineering, electricals"),
 ("Butibori","Nagpur","Nagpur","Textiles, engineering, power; MIDC plug-and-play sheds tendered (S40)"),
 ("Hingna","Nagpur","Nagpur","Engineering, auto components"),
 ("MIHAN","Nagpur","Nagpur","SEZ, aviation MRO, IT, logistics hub"),
]
estates=[]
for i,(n,d,dv,spec) in enumerate(EST):
    estates.append(dict(id=f"E{i+1:02d}",name=n,district=d,division=dv,specialisation=spec,
        units=None,units_status="Unavailable",units_authority="MIDC Regional Office / estate association",
        anchors=None,associations=None,midc_officer=None,status="Unverified",
        note="Location and specialisation are analyst reference knowledge, not re-verified in this release. Unit counts, anchors and officers not researched.",source="S23"))

# ---------------------------------------------------------------- districts
districts=[]
state_total = sum(v[3] for v in U23.values())
assert state_total==3669345, state_total
for dv,lst in DIV.items():
    for d in lst:
        m,s,md,t = U23[d]
        rec = dict(id="D-"+d.replace(" ","").replace(".",""), name=d, division=dv, aliases=ALIAS.get(d,[]),
            map_name=MAPNAME.get(d,d),
            udyam_dec2023=dict(micro=m,small=s,medium=md,total=t,period="01.07.2020-04.12.2023",status="Verified",
                              population="Udyam Registration Portal only (excludes UAP); cumulative registrations, not active units",source="S02"),
            share_of_state_pct=round(100*t/state_total,2),
            small_medium_share_pct=round(100*(s+md)/t,2),
            fy2223=None, odop=[x.strip() for x in ODOP[d].split(";")], odop_source="S24",
            estates=[e["id"] for e in estates if e["district"]==d])
        if d in F23:
            a=F23[d]; rec["fy2223"]=dict(micro=a[0],small=a[1],medium=a[2],total=a[3],manufacturing=a[4],services=a[5],trading=a[6],
                 mfg_share_pct=round(100*a[4]/a[3],1),period="FY2022-23 new registrations",status="Verified",source="S25")
        # unavailable fields - explicit
        rec["unavailable"]={
          "Udyam Assist (UAP) district split":"Ministry of MSME / Udyam portal dashboard",
          "Latest (2025-26) district registrations":"Lok Sabha annexures / Udyam dashboard - not retrieved",
          "District Domestic Product & per-capita income":"DES Maharashtra (District Socio-Economic Review)",
          "District exports":"DGCI&S district data / DGFT District Export Action Plan",
          "Credit-deposit ratio (district)":"SLBC Maharashtra quarterly agenda (Bank of Maharashtra)",
          "Collector, ZP CEO, GM-DIC, LDM, NABARD DDM names":"District Collectorate website / GAD transfer orders",
          "District industrial & export action plans":"DIC / District Export Promotion Committee",
        }
        districts.append(rec)
assert len(districts)==36

# ---------------------------------------------------------------- state metrics
metrics = [
 # id, label, value, unit, period, population/definition, status, source, note
 ("M01","Udyam + UAP registrations (cumulative)",9429751,"enterprises","01.07.2020-30.11.2025","Udyam Registration Portal + Udyam Assist Platform; cumulative, includes informal micro units on UAP","Verified","S01","Sum of year columns in Annexure-I (2025-26 = Apr-Nov only)."),
 ("M02","Udyam-registered MSMEs (Economic Survey)",6385000,"enterprises","December 2025","Udyam portal (Economic Survey definition; UAP apparently excluded)","Verified","S03","62.11 lakh micro, 1.55 lakh small, 0.18 lakh medium."),
 ("M03","Micro share of Udyam MSMEs",97.3,"%","December 2025","Computed from M02 composition","Estimated","S03","62.11 / 63.85."),
 ("M04","Employment reported on Udyam",25284000,"persons","December 2025","Self-reported at registration; not independently measured","Verified","S03",""),
 ("M05","Employment reported on Udyam + UAP",29462353,"persons","to 31.07.2025","Self-reported at registration","Verified","S08",""),
 ("M06","Women-owned MSMEs (Udyam + UAP)",3067364,"enterprises","to 31.07.2025","Ownership as declared at registration","Verified","S08","35.3% of 87,00,197 registrations on the same base."),
 ("M07","Maharashtra share of India Udyam + UAP",13.05,"%","30.11.2025","Computed: 94,29,751 / 7,22,32,207","Estimated","S01","IBEF reports 12.95% at 27.02.2026 (S32)."),
 ("M08","Nominal GSDP",5100597,"Rs crore","2025-26 (Advance Estimates)","Current prices","Verified","S03",""),
 ("M09","Real GSDP growth",7.9,"%","2025-26 (AE)","Constant 2011-12 prices","Verified","S03","2024-25: 7.3%."),
 ("M10","Per capita state income",347903,"Rs","2025-26 (AE)","Current prices","Verified","S03","National: Rs 2,19,575."),
 ("M11","Share of India nominal GDP",14.0,"%","2024-25 (FRE)","","Verified","S03",""),
 ("M12","Merchandise exports",65912.79,"USD million","FY2024-25","DGCIS state of origin","Verified","S09","15% of India. FY2022-23: 72,437.52; FY2023-24: 67,201.71."),
 ("M13","Merchandise exports (INR)",557270.67,"Rs crore","FY2024-25","DGCIS & GoM","Verified","S10","FY2025-26 Apr-Sep: Rs 1,44,281.16 cr (partial year - do not annualise)."),
 ("M14","Bank credit-deposit ratio",98.1,"%","30.09.2025","All scheduled banks in state","Verified","S03","Deposits Rs 53.40 lakh cr; gross credit Rs 52.39 lakh cr."),
 ("M15","Priority-sector Annual Credit Plan",806000,"Rs crore","2025-26","ACP target; MSME = 66.1%","Verified","S03",""),
 ("M16","Concessional credit disbursed to MSMEs by SCBs",464031.77,"Rs crore","2024-25","Per RBI via Ministry of MSME","Verified","S12","2022-23: 3,26,353.90; 2023-24: 4,38,730.12."),
 ("M17","CGTMSE guarantees approved (Maharashtra)",238128,"guarantees","2024-25","Credit Guarantee Scheme for MSEs","Corroborated","S26","Amount Rs 39,989 cr; 2022-23: 66,055 / Rs 11,926 cr."),
 ("M18","PMEGP units assisted (Maharashtra incl. Daman & Diu)",13211,"units","FY2021-22 to 29.07.2025","Margin-money-linked micro units","Verified","S27","Estimated employment 1,05,688."),
 ("M19","RAMP: MSMEs benefited in Maharashtra (Ministry count)",64752,"MSMEs","to Dec 2025","Ministry Annexure","Verified","S04","State reports 1.85 lakh beneficiaries / ~94,000 unique MSMEs by July 2026 (S05) - different counting basis."),
 ("M20","RAMP funds received by Maharashtra",189.49,"Rs crore","programme to March 2027 (reported July 2026)","Reported by MSSIDC","Corroborated","S05","Not reconciled with a Ministry release statement."),
 ("M21","Unemployment rate (15+)",3.3,"%","PLFS 2023-24","Usual status","Verified","S03","LFPR 59.0%; female LFPR 40.1%."),
 ("M22","FDI share Oct 2019-Mar 2025",31.0,"%","Oct 2019-Mar 2025","DPIIT","Verified","S03",""),
 ("M23","Fiscal deficit",2.7,"% of GSDP","2025-26 BE","","Verified","S03","Debt stock 18.3% of GSDP."),
 ("M24","State budget net expenditure",769467,"Rs crore","2026-27 BE","","Verified","S11","Capital outlay Rs 97,498 cr."),
 ("M25","Startups share of India",17.0,"%","10.02.2026","DPIIT-recognised","Verified","S03",""),
 ("M26","MIDC industrial areas",289,"areas","MIDC website (undated)","MIDC-developed","Unverified","S23","MIDC site shows both 289 areas/66,273 ha and 300 areas/1,01,171 ha - disputed."),
]
mets=[dict(id=a,label=b,value=c,unit=d,period=e,definition=f,status=g,source=h,note=i) for a,b,c,d,e,f,g,h,i in metrics]

registrations_by_year = dict(years=["2020-21","2021-22","2022-23","2023-24","2024-25","2025-26 (Apr-Nov)"],
  states={"Maharashtra":[640087,963540,1205973,2726316,2564466,1329369],"Uttar Pradesh":[217151,412762,1468866,2518455,2013970,1172198],
  "Tamil Nadu":[309284,536698,725974,1769419,1666424,778500],"Gujarat":[243691,393791,518068,1387206,986437,530160],
  "Karnataka":[150898,312244,420050,1536197,1709727,545481],"Telangana":[96664,159971,229277,1021311,893126,1139076],
  "Rajasthan":[233505,389821,515117,1131039,1249169,573678],"West Bengal":[62646,168892,277007,2764631,1092562,523824],
  "All India":[2822317,5106805,8523752,24866115,20624431,10288787]},
  population="Udyam + UAP, new registrations per financial year",status="Verified",source="S01")

POP2011={"Maharashtra":112374333,"Uttar Pradesh":199812341,"Tamil Nadu":72147030,"Gujarat":60439692,"Karnataka":61095297,
 "Telangana":35003674,"Rajasthan":68548437,"West Bengal":91276115}
interstate=[]
women={"Maharashtra":(8700197,3067364,29462353),"Gujarat":(3779615,1038175,14898156),"Tamil Nadu":(5344057,2354170,27856442),
 "Uttar Pradesh":(7158218,2273255,29760201),"Karnataka":(4392344,1964978,23364642)}
pci={"Telangana":387623,"Karnataka":380906,"Tamil Nadu":361619,"Gujarat":327195,"Maharashtra":317801}
exp_usd_bn={"Maharashtra":(65.91,"S09","Verified"),"Tamil Nadu":(52.1,"S30","Corroborated"),"Karnataka":(30.5,"S30","Corroborated"),
 "Uttar Pradesh":(22.0,"S30","Corroborated"),"Telangana":(19.1,"S29","Corroborated")}
for st,arr in registrations_by_year["states"].items():
    if st=="All India": continue
    tot=sum(arr)
    w=women.get(st)
    interstate.append(dict(state=st,udyam_uap_cum_nov2025=tot,per_lakh_pop_2011=round(tot/POP2011[st]*1e5),
        women_share_pct=round(100*w[1]/w[0],1) if w else None,emp_per_enterprise=round(w[2]/w[0],2) if w else None,
        pci_2024_25=pci.get(st),exports_usd_bn_fy25=exp_usd_bn.get(st,(None,))[0],
        exports_source=exp_usd_bn.get(st,(None,None))[1]))
interstate_note=("Registrations S01 (Verified). Per-lakh uses Census 2011 population - an outdated denominator, so treat as Estimated. "
 "Women share & employment/enterprise from S08 (to 31.07.2025). Per-capita income 2024-25 FRE from S28. "
 "Gujarat FY25 exports: Rs 9.83 lakh cr / 26.6% of India (S31, INR basis - not shown in USD column to avoid mixing bases).")

# ---------------------------------------------------------------- audit of prior report
audit=[
 ("Udyam registrations","37.12 lakh","Dec 2023","36.69 lakh (Udyam only, to 04.12.2023); 63.85 lakh Udyam (Dec 2025); 94.30 lakh Udyam+UAP (30.11.2025)","Dec 2025 / Nov 2025","S02;S03;S01","Revised","High","The prior figure was close for its date. It is now stale and its population (Udyam only vs Udyam+UAP) was not stated."),
 ("Maharashtra share of India MSMEs","17%","2023","13.05% of Udyam+UAP (Nov 2025); IBEF 12.95% (Feb 2026)","Nov 2025","S01;S32","Revised","High","Share fell as UP, West Bengal and others registered UAP units faster. The 17% applied to an earlier, Udyam-only base."),
 ("Enterprises 'across broader definitions'","82.63 lakh","unstated","Not reproducible. Closest official bases: 87.0 lakh Udyam+UAP (Jul 2025) and 94.3 lakh (Nov 2025)","Jul/Nov 2025","S08;S01","Disputed","Medium","Original source (a lender blog) gave no definition. Do not use."),
 ("MSME employment","over 10 million","unstated","252.84 lakh reported on Udyam (Dec 2025); 294.6 lakh on Udyam+UAP (Jul 2025)","Dec 2025","S03;S08","Revised","Medium","The new figures are self-reported at registration and cumulative; they overstate jobs in operating enterprises. No independent employment count was found."),
 ("Annual MSME exports","Rs 1.95 lakh crore (USD 24.25 bn)","FY2022-23","State total merchandise exports USD 65.91 bn / Rs 5.57 lakh cr (FY25). MSME-only state exports for FY24-25: Unavailable","FY2024-25","S09;S10","Historical","Medium","The prior figure was the DGCI&S MSME-only export value for FY23. The report mixed it with total exports. No later state-level MSME export split was found."),
 ("Largest vs second-largest MSME exporter","Both claimed","FY23","Second after Gujarat (MSME exports FY23); also second in total merchandise exports FY25","FY23/FY25","S29;S31","Revised","High","The contradiction came from mixing registrations (Maharashtra 1st) with exports (Gujarat 1st)."),
 ("Manufacturing/services/trading split","37% / 35% / 28%","unstated","FY2022-23 new registrations in 6 largest districts: manufacturing 19-20%, services 28-41%, trading 37-53%","FY2022-23","S25","Disputed","Medium","Manufacturing share is far lower than claimed. A statewide split for the cumulative stock was not retrieved."),
 ("Micro share","97%","2023","97.3% (Dec 2025)","Dec 2025","S03","Verified","High","Consistent."),
 ("Mumbai-Pune concentration","60-65% of enterprises","unstated","47.5% (Mumbai City + Suburban + Thane + Palghar + Raigad + Pune) of Udyam registrations to Dec 2023","Dec 2023","S02","Revised","High","Computed from the official district table."),
 ("District estimates (Mumbai 12-15 lakh, Pune 8-10 lakh, Thane 6-8 lakh, Nashik 4-5 lakh, Nagpur 3-4 lakh)","as stated","unstated","Mumbai City+Suburban 5.39 lakh; Pune 5.59 lakh; Thane 4.00 lakh; Nashik 1.81 lakh; Nagpur 1.63 lakh (Udyam, Dec 2023)","Dec 2023","S02","Disputed","High","The prior district estimates added up to more than the state total. They were not sourced."),
 ("Sector enterprise counts (engineering 15-20 lakh, textiles 12-15 lakh, food 10-12 lakh, etc.)","as stated","unstated","Unavailable from official sources at this granularity","-","","Disputed","Low","These ranges summed above the state total and did not reconcile with the sector split above. Removed."),
 ("Women entrepreneurship","7.6 lakh (20.5%)","unstated","30.67 lakh women-owned of 87.0 lakh (35.3%) on Udyam+UAP","to 31.07.2025","S08","Revised","High","UAP added many women-owned informal micro units."),
 ("Digital maturity","12% fully digital","unstated","Unavailable (no Maharashtra-specific survey found)","-","","Unverified","Low","The claim came from a national vendor survey. Do not present it as a state statistic."),
 ("Computer / internet use","8.79% / 7.18%","unstated (likely NSS 73rd round, 2015-16)","Unavailable for a recent period","-","","Historical","Low","Older than ten years. Treat as historical only."),
 ("Accounting/POS/CRM software adoption","29% / 17% / 14%","unstated","Unavailable for Maharashtra","-","","Unverified","Low","Vendor survey of 'tech-savvy' MSMEs, national. Not a state statistic."),
 ("Formal credit penetration","14% of MSMEs access formal credit","unstated","Unavailable for Maharashtra","-","","Unverified","Low","No primary source found."),
 ("National MSME credit gap","Rs 28.24 lakh crore","unstated","Unavailable (no primary source found)","-","","Unverified","Low","Keep out of decision documents until sourced."),
 ("MSME credit flow","not quantified","-","Concessional credit disbursed to MSMEs by SCBs in Maharashtra: Rs 4,64,031.77 cr (FY25)","FY2024-25","S12","Verified","High","New, primary figure."),
 ("Credit guarantees","CGTMSE Rs 1 lakh crore nationally FY23","FY23","Maharashtra 2,38,128 guarantees / Rs 39,989 cr (FY25)","FY2024-25","S26","Corroborated","Medium","State-specific figure replaces a national one."),
 ("NBFC MSME credit growth","39% YoY","unstated","Unavailable for Maharashtra","-","","Unverified","Low",""),
 ("GNPA","2.2% (Sept 2024, lowest in 12 years)","Sep 2024","National figure; not Maharashtra-specific","Sep 2024","","Historical","Low","Should not be presented as a state statistic."),
 ("Investment trend","Udyam MSME investments fell from 61% to 23%","FY22-FY24","Unavailable / not interpretable","-","","Unverified","Low","The prior claim has no clear denominator."),
 ("Export recovery","USD 16.8 bn to 24.2 bn","FY21-FY23","Historical MSME export values; total state exports since fell 9% FY23 to FY25 (USD 72.44 bn to 65.91 bn)","FY2024-25","S09","Historical","Medium","Recovery has reversed for total exports."),
 ("MIDC industrial areas","289 areas / 66,273 ha","unstated","MIDC site shows both 289 / 66,273 ha and 300 / 1,01,171 ha","undated","S23","Disputed","Medium","Ask MIDC for the current land bank figure."),
]
audit_rows=[dict(metric=a,previous_value=b,previous_period=c,latest_value=d,current_period=e,latest_source=f,status=g,confidence=h,commentary=i) for a,b,c,d,e,f,g,h,i in audit]

# ---------------------------------------------------------------- people (only verified public roles; no contact info invented)
people=[
 ("P01","Devendra Fadnavis","Chief Minister of Maharashtra; holds Finance & Planning (since 31.01.2026), Home, Energy","Political","BJP","State","S21;S36","Corroborated","Finance & Planning reassigned after Ajit Pawar's death; NCP has asked for them back (verify before relying)."),
 ("P02","Eknath Shinde","Deputy Chief Minister; Urban Development (Dec 2024 allocation)","Political","Shiv Sena","State","S22","Corroborated","Portfolio list dates from Dec 2024 - verify."),
 ("P03","Sunetra Pawar","Deputy Chief Minister (from 31.01.2026); State Excise, Sports & Youth Welfare, Minorities Development & Aukaf; Guardian Minister Pune & Beed","Political","NCP","State","S21","Corroborated",""),
 ("P04","Uday Samant","Cabinet Minister, Industries and Marathi Language (since 21.12.2024); Guardian Minister Ratnagiri","Political","Shiv Sena","State","S22","Corroborated","Political oversight of Industries, Investment & Services Department; financial sanction rests with department/Finance."),
 ("P05","Indranil Naik","Minister of State, Industries; Vice-Chairman, MIDC board","Political",None,"State","S23","Verified",""),
 ("P06","Mangal Prabhat Lodha","Minister, Skill Development, Employment, Entrepreneurship & Innovation (Dec 2024 allocation)","Political","BJP","State","S22","Historical","Not re-verified for Dec 2026."),
 ("P07","Manisha Patankar-Mhaiskar","Chief Secretary, Government of Maharashtra (from 30.11.2026); IAS 1992, Maharashtra cadre","Bureaucrat","IAS","State","S18","Corroborated","Previously ACS Home (Feb 2026). Superannuation March 2029."),
 ("P08","P. Anbalagan","Principal Secretary (Industries), Industries Department","Bureaucrat","IAS","State","S16","Corroborated","Issued the July 2026 restructuring GR; posted Dec 2024."),
 ("P09","Kadambari Balkawade","Development Commissioner (Industries), Directorate of Industries (from June 2026); IAS 2010","Bureaucrat","IAS","State","S20","Corroborated","Post title may have changed with the July 2026 creation of the Commissionerate of Industries - verify."),
 ("P10","Deependra Singh Kushwah","Chief Executive Officer, MIDC (from 16.06.2026); IAS 2006","Bureaucrat","IAS","State","S19;S41","Corroborated","Earlier Development Commissioner (Industries)."),
 ("P11","Prerna Deshbhratar","Commissioner, MSME and Managing Director, MSSIDC (July 2026); IAS 2010","Bureaucrat","IAS","State","S17","Corroborated","MSSIDC is the State Nodal Agency for RAMP; MSME Commissioner is ex-officio MD MSSIDC (S16)."),
 ("P12","Varsha Thakur Ghuge","Joint CEO, MIDC (April 2026)","Bureaucrat","IAS","State","S44","Unverified","Single secondary source."),
 ("P13","S. S. Muddamwar","Joint Director of Industries (spoke at VIA, Nagpur, Jan 2026)","Bureaucrat","State service","Division","S42","Unverified","Region of charge not confirmed."),
 ("P14","Rajesh Zanzad","Chief Engineer, MIDC (Sept 2026)","Bureaucrat",None,"State","S41","Unverified",""),
 ("P15","Manohar Pote","Regional Officer, MIDC (present at Nagpur meeting, Sept 2026)","Bureaucrat",None,"Division","S41","Unverified","Region not confirmed."),
 ("P16","Shaila A","Secretary (Textile), Co-operation, Marketing & Textile Dept (July 2026); IAS 2003","Bureaucrat","IAS","State","S17","Corroborated",""),
 ("P17","Vikas Pansare","Former MD, MSSIDC (16.09.2025 - July 2026); now Director of Tourism; IAS 2014","Bureaucrat","IAS","State","S17;S47","Historical","Led RAMP roll-out in Maharashtra. Useful for context, no longer in charge."),
 ("P18","P. Velrasu","Former CEO, MIDC; now Secretary (Forest) from June 2026; IAS 2002","Bureaucrat","IAS","State","S19","Historical",""),
 ("P19","Shobha Karandlaje","Minister of State, Ministry of MSME (Government of India)","Political","BJP","Central","S01;S12","Corroborated","Answered MSME Lok Sabha questions Dec 2025 and Feb 2026."),
 ("P20","Jitin Prasada","Minister of State, Commerce & Industry (Government of India)","Political","BJP","Central","S09","Corroborated","Answered export question March 2026."),
]
people_rows=[dict(id=a,name=b,designation=c,kind=d,affiliation=e,level=f,source=g,status=h,note=i,
                  email=None,phone=None,email_note="Not collected - use official department channels") for a,b,c,d,e,f,g,h,i in people]
# Two official contact channels published by MIDC (S23)
people_rows[3]["email"]="min.industry@maharashtra.gov.in"; people_rows[3]["email_note"]="Industries Minister's office address as published on MIDC board page (S23)"
people_rows[7]["email"]="psec.industry@maharashtra.gov.in"; people_rows[7]["email_note"]="Principal Secretary (Industry) office address as published on MIDC board page (S23)"

# positions to fill (district / divisional) - explicitly unavailable
positions=[]
for d in districts:
    for role in ["District Collector","CEO, Zilla Parishad","General Manager, District Industries Centre","Lead District Manager","District Development Manager, NABARD","District Skill Development Officer"]:
        positions.append(dict(district=d["name"],role=role,name=None,status="Unavailable",where="District Collectorate website / GAD transfer orders / SLBC LDM list"))

# ---------------------------------------------------------------- institutions
inst=[
 ("I01","Industries, Investment & Services Department","State","Renamed under MIISP 2025; Principal Secretary (Industries) heads administration","S14","Verified"),
 ("I02","Commissionerate of Industries","State","Large/mega projects; administrative control of MAITRI cell and Invest Maharashtra (from July 2026)","S16","Corroborated"),
 ("I03","Commissionerate of MSME","State","New (Budget 2026-27; GR July 2026). Commissioner is ex-officio MD of MSSIDC","S16;S33","Corroborated"),
 ("I04","Commissionerate of Services","State","Nodal body for services & emerging tech (July 2026)","S16","Corroborated"),
 ("I05","Maharashtra Industrial Development Corporation (MIDC)","State","Industrial land and infrastructure; special planning authority","S23","Verified"),
 ("I06","Maharashtra Small Scale Industries Development Corporation (MSSIDC)","State","State Nodal Agency for RAMP; Business Facilitation Centres in all 36 districts","S05","Corroborated"),
 ("I07","Invest Maharashtra","State","Unified investment promotion agency; Rs 3,000 cr outlay announced","S15","Corroborated"),
 ("I08","MAITRI (single window)","State","Single-window cell under Commissioner of Industries","S16","Corroborated"),
 ("I09","District Industries Centres (36)","District","GM-DIC per district; ODOP and DEH implementation","S45","Corroborated"),
 ("I10","SLBC Maharashtra (convenor: Bank of Maharashtra)","State","Annual credit plan, district CD ratios","S37","Verified"),
 ("I11","Ministry of MSME / Office of DC(MSME)","Central","RAMP, PMEGP, CGTMSE, ZED, Udyam","S04","Verified"),
 ("I12","MSME-DFO Mumbai and MSME-DFO Nagpur","Central","Ministry field offices for Maharashtra (listed on DC-MSME site)","","Unverified"),
 ("I13","DGFT regional authorities (Mumbai, Pune, Nagpur, etc.)","Central","Districts as Export Hubs, DEPCs","S45","Unverified"),
 ("I14","World Bank (RAMP financier)","Multilateral","USD 500 mn programme-for-results loan","S06","Verified"),
 ("I15","SIDBI","Central","MSME refinance & direct lending; RAMP partner","","Unverified"),
 ("I16","CGTMSE","Central","Credit guarantees for MSEs","S26","Corroborated"),
 ("I17","IIM Mumbai","Academic","Business Accelerator Programme for exporters under RAMP Maharashtra","S05","Corroborated"),
]
institutions=[dict(id=a,name=b,level=c,role=d,source=e,status=f) for a,b,c,d,e,f in inst]

# ---------------------------------------------------------------- schemes
SCH=[
 # id,name,owner,status,dept,agency,launch,maharashtra_data,source,conf,private_role
 ("SC01","Raising and Accelerating MSME Performance (RAMP)","Central (World Bank-assisted)","Active (programme to March 2027)","Ministry of MSME","MSSIDC (State Nodal Agency)","2022","64,752 MSMEs benefited (Ministry, Dec 2025); 1.85 lakh beneficiaries / ~94,000 unique MSMEs; Rs 189.49 cr received (MSSIDC, Jul 2026)","S04;S05;S06","Verified","Training partners, export accelerators, digital solutions - soft interventions favoured"),
 ("SC02","Prime Minister's Employment Generation Programme (PMEGP)","Central","Active","Ministry of MSME","KVIC, KVIB, DICs + banks","2008","13,211 units / 1,05,688 est. jobs FY22 to Jul 2025","S27","Verified","EDP training; DPR preparation support"),
 ("SC03","Chief Minister Employment Generation Programme (CMEGP)","State","Active (status per state sources - verify)","Industries Department","DICs, KVIB + banks","2019","Unavailable","","Unverified","DPR and application facilitation"),
 ("SC04","Pradhan Mantri MUDRA Yojana","Central","Active","Department of Financial Services","Banks, NBFCs, MFIs","2015","Maharashtra 2025-26 data unavailable","","Unverified","Embedded lending / origination"),
 ("SC05","Credit Guarantee Scheme for MSEs (CGTMSE)","Central","Active","Ministry of MSME","CGTMSE + member lending institutions","2000","2,38,128 guarantees / Rs 39,989 cr in FY25","S26","Corroborated","Credit-readiness tools; lender workflow automation"),
 ("SC06","PM Vishwakarma","Central","Active","Ministry of MSME","MSME-DFOs, CSCs","2023","Unavailable","","Unverified","Skilling & toolkit partners"),
 ("SC07","MSE Cluster Development Programme (MSE-CDP)","Central","Active","Ministry of MSME","State govt / SPVs","2007","No Maharashtra project pending approval (2021); later data unavailable","","Historical","CFC technology suppliers, PMC"),
 ("SC08","SFURTI (traditional industry clusters)","Central","Active","Ministry of MSME","KVIC / Coir Board / nodal agencies","2005","Unavailable","","Unverified","Technical agencies, market linkage"),
 ("SC09","MSME Sustainable (ZED) Certification","Central","Active (ZED 2.0 since Sept 2024)","Ministry of MSME","QCI","2022","MIISP 2025 reimburses 50% of ZED cost for registered MSMEs","S12;S13","Corroborated","Consultants for certification readiness"),
 ("SC10","MSME Champions / Technology Centres / Extension Centres (TCEC)","Central","Active","Ministry of MSME","Office of DC(MSME)","2023","EC Waluj operational; EC Solapur approved 16.12.2025","S12","Verified","Training, tool-room partnerships"),
 ("SC11","Public Procurement Policy for MSEs / GeM","Central","Active","Ministry of MSME / Ministry of Commerce","All central buyers","2012","25% MSE target incl. 4% SC/ST and 3% women","S12","Verified","GeM onboarding & bid support"),
 ("SC12","TReDS (invoice discounting)","Central (RBI-regulated)","Active","RBI / Ministry of Finance","RXIL, M1xchange, Invoicemart, others","2017","Maharashtra participation data unavailable","","Unverified","ERP integration, receivables tools"),
 ("SC13","MSME Samadhaan / MSEFC (delayed payments)","Central + State MSEFCs","Active (ODR portal June 2025)","Ministry of MSME","State MSEFCs","2017","National pending amount Rs 31,039 cr (Dec 2025); Maharashtra split unavailable","S39","Corroborated","Receivables tracking tools"),
 ("SC14","Districts as Export Hubs / ODOP","Central (DGFT/DPIIT) + State","Active","Department of Commerce","DGFT, DICs, DEPCs","2019","Products identified for all 36 districts; booklet lists 131 products","S45;S24","Verified","Export readiness training; documentation tools"),
 ("SC15","PM Formalisation of Micro Food Processing Enterprises (PMFME)","Centrally sponsored","Active (verify extension)","Ministry of Food Processing Industries","State nodal agency (Agriculture)","2020","ODOP approved for all 36 Maharashtra districts (MoFPI)","","Corroborated","DPR consultants, packaging/branding"),
 ("SC16","Maharashtra Industries, Investment & Services Policy 2025 (MIISP)","State","Active (31.12.2025 to ~30.12.2030)","Industries, Investment & Services Department","Commissionerates of Industries / MSME / Services","2025","Targets Rs 70.5 lakh cr investment, 50 lakh jobs; taluka A/B/C/D/D+ incentive zoning retained","S13;S14;S15","Corroborated","Incentive application support; MSME policy still to be notified separately (PwC)"),
 ("SC17","Package Scheme of Incentives 2019","State","Superseded by MIISP 2025 for new units (legacy claims continue)","Industries Department","Directorate of Industries","2019","-","S14","Historical","-"),
 ("SC18","MSME centres in every district (Budget 2026-27)","State","Announced","Industries Department","MSME Commissionerate","2026","Budget announcement; implementation status unavailable","S34","Corroborated","Centre operation, digital services"),
 ("SC19","Invest Maharashtra digital platform","State","Announced / under development","Industries Department","Invest Maharashtra","2026","Budget 2026-27 announcement","S34","Corroborated","Platform build, investor CRM"),
 ("SC20","Stand-Up India","Central","Status after 2025 not verified","Department of Financial Services","Banks","2016","Unavailable","","Unverified","-"),
]
schemes=[dict(id=a,name=b,owner=c,status=d,department=e,agency=f,launch=g,maharashtra=h,source=i,confidence=j,private_role=k) for a,b,c,d,e,f,g,h,i,j,k in SCH]

# ---------------------------------------------------------------- money records (11 separate fields, null when unknown)
def money(id_,name,src_level,dept,scheme,fy,fields,source,status,note):
    base={k:None for k in ["total_outlay","budget_estimate","revised_estimate","admin_sanction","financial_sanction","funds_released","contract_value","actual_expenditure","committed_expenditure","unspent_balance","utilisation_pct"]}
    base.update(fields)
    return dict(id=id_,name=name,funding_source=src_level,department=dept,scheme=scheme,fy=fy,unit="Rs crore",source=source,status=status,note=note,verified=RETRIEVED,**base)
money_rows=[
 money("F01","RAMP - national programme","Central + World Bank loan","Ministry of MSME","SC01","FY2022-23 to FY2026-27",{"total_outlay":6062.45},"S06","Verified","USD 808 mn; World Bank Rs 3,750 cr; GoI Rs 2,312.45 cr."),
 money("F02","RAMP - SIP gap funding approved (all States/UTs)","Central","Ministry of MSME","SC01","cumulative to Dec 2025",{"admin_sanction":3031.77},"S04","Verified","Earlier answer (Mar 2025) cited Rs 3,146 cr - figures differ by date."),
 money("F03","RAMP - World Bank reimbursement claimed","World Bank","Ministry of MSME","SC01","cumulative to Dec 2025",{"funds_released":2156.6},"S04","Verified","USD 257.23 mn against DLIs. This is a claim on the loan, not state expenditure."),
 money("F04","RAMP - Maharashtra receipts","Central (via RAMP)","MSSIDC","SC01","programme to March 2027",{"funds_released":189.49},"S05","Corroborated","Reported by MSSIDC; utilisation not published."),
 money("F05","Maharashtra State Budget - net expenditure","State","Finance Department","-","2026-27 BE",{"budget_estimate":769467},"S11","Verified","2025-26 RE: Rs 7,55,920 cr."),
 money("F06","Maharashtra capital outlay","State","Finance Department","-","2026-27 BE",{"budget_estimate":97498,"revised_estimate":None},"S11","Verified","2025-26 RE: Rs 97,959 cr."),
 money("F07","Annual plan (department-wise) outlay","State","Planning Department","-","2026-27",{"budget_estimate":208886.16},"S36","Corroborated","Energy dept highest at Rs 27,963 cr."),
 money("F08","Industry, MSME & employment provisions (headline)","State","Industries Department","-","2026-27 BE",{"budget_estimate":1061},"S35","Unverified","Newspaper headline figure. Check Demand for Grants before use."),
 money("F09","Invest Maharashtra agency outlay","State","Industries Department","SC19","MIISP 2025 period",{"total_outlay":3000},"S15","Corroborated","Multi-year; annual split unavailable."),
 money("F10","PMEGP margin money - national","Central","Ministry of MSME","SC02","FY2024-25 (to 28.01.2025)",{"budget_estimate":1843,"actual_expenditure":1528.77},"S38","Verified","State-wise funds are not allotted (central sector scheme). Utilisation 83% at date - partial year."),
 money("F11","CGTMSE guarantees approved - Maharashtra","Central (guarantee)","CGTMSE","SC05","FY2024-25",{"financial_sanction":39989},"S26","Corroborated","Guarantee cover, not government expenditure. Do not add to budgets."),
]
for r in money_rows:
    if r["actual_expenditure"] and r["budget_estimate"]:
        r["utilisation_pct"]=round(100*r["actual_expenditure"]/r["budget_estimate"],1)

# ---------------------------------------------------------------- projects (announced / under way) - no live tenders verified
PRJ=[
 ("PR01","MSME Commissionerate set-up","Industries Department","Statewide","State","Operational (GR July 2026)","S16;S33","Corroborated"),
 ("PR02","Business Facilitation Centres in all 36 districts (RAMP)","MSSIDC","All 36","RAMP","Operational (reported)","S05","Corroborated"),
 ("PR03","RAMP export Business Accelerator with IIM Mumbai","MSSIDC / IIM Mumbai","Statewide","RAMP","Under implementation","S05","Corroborated"),
 ("PR04","Invest Maharashtra digital platform","Invest Maharashtra","Statewide","State budget","Announced (Budget 2026-27)","S34","Corroborated"),
 ("PR05","MSME centres in every district","MSME Commissionerate","All 36","State budget","Announced (Budget 2026-27)","S34","Corroborated"),
 ("PR06","MSME Extension Centre, Waluj","Office of DC(MSME)","Chhatrapati Sambhajinagar","Central (TCEC)","Operational","S12","Verified"),
 ("PR07","MSME Extension Centre, Solapur","Office of DC(MSME)","Solapur","Central (TCEC)","Approved 16.12.2025","S12","Verified"),
 ("PR08","MIDC greenfield industrial areas - Dighi-Mangaon, Khalapur","MIDC","Raigad","MIDC","Proposed","S40","Verified"),
 ("PR09","MIDC plug-and-play sheds, Additional Butibori (MIDC/MahaTenders/2025/06)","MIDC","Nagpur","MIDC","Tendered 2025 - outcome not verified","S40","Historical"),
 ("PR10","Gadchiroli steel hub","State / private investors","Gadchiroli","State budget","Announced (Budget 2026-27)","S34","Unverified"),
]
projects=[dict(id=a,name=b,owner=c,district=d,funding=e,stage=f,source=g,status=h,tender_ref=None,estimated_value=None,awarded_value=None,deadline=None,live=False) for a,b,c,d,e,f,g,h in PRJ]

# ---------------------------------------------------------------- associations (names only where confident; leadership not researched)
ASSOC=[
 ("A01","Mahratta Chamber of Commerce, Industries & Agriculture (MCCIA)","Pune","Multi-sector chamber"),
 ("A02","Maharashtra Chamber of Commerce, Industry & Agriculture (MACCIA)","Statewide (Mumbai HQ)","State chamber"),
 ("A03","Indian Merchants' Chamber (IMC)","Mumbai","Chamber"),
 ("A04","CII Western Region / CII Maharashtra","Statewide","National industry body"),
 ("A05","FICCI Maharashtra State Council","Statewide","National industry body"),
 ("A06","ASSOCHAM Maharashtra State Council","Statewide","National industry body; runs MahaMSMErashtra summit (S47)"),
 ("A07","Chamber of Marathwada Industries & Agriculture (CMIA)","Chhatrapati Sambhajinagar","Regional chamber"),
 ("A08","Marathwada Association of Small Scale Industries & Agriculture (MASSIA)","Chhatrapati Sambhajinagar","MSME association"),
 ("A09","Thane Small Scale Industries Association (TSSIA)","Thane (Wagle)","MSME estate association"),
 ("A10","Vidarbha Industries Association (VIA)","Nagpur","Regional association; MSME Forum (S42)"),
 ("A11","Nashik Industries & Manufacturers Association (NIMA)","Nashik","Regional association"),
]
associations=[dict(id=a,name=b,coverage=c,type=d,president=None,leadership_status="Not researched in this release",website=None,status="Unverified") for a,b,c,d in ASSOC]

# ---------------------------------------------------------------- opportunities (analyst concepts)
# params: cap, need, fund, comm, feas, scal, pilot, comp, recur, impact  (0-10 each, analyst judgement)
OPP=[
 ("O01","MSME Scheme Discovery & Eligibility Engine","New SaaS / GovTech","Commissionerate of MSME","SC16;SC01",[4,8,6,6,8,9,8,6,7,7],"Partnership / new build","94 lakh registrations but low scheme awareness; new MSME Commissionerate needs a citizen-facing layer","Pune, Nashik","Prerna Deshbhratar (Commissioner MSME)","Medium"),
 ("O02","District Export & Logistics Skill Labs","Softlink Academy","MSSIDC (RAMP) / DGFT DEPCs","SC01;SC14",[9,7,6,6,8,7,8,7,6,7],"Existing capability","State exports fell 9% FY23-FY25; RAMP already funds export workshops and an IIM accelerator","Chhatrapati Sambhajinagar, Kolhapur, Nagpur","MSSIDC / MSME Commissionerate","Medium"),
 ("O03","Maharashtra Export Enablement Platform (first-time exporters)","Softlink Global","Industries Dept (Export division) / DGFT","SC14",[9,8,5,7,7,8,6,6,8,7],"Existing capability + new module","131 ODOP products across 36 districts; Maharashtra exports declining while TN/Telangana grow","Solapur, Jalgaon, Ratnagiri","Commissioner of Industries (Export division)","Medium"),
 ("O04","MSME Credit & Receivables Intelligence (TReDS/Samadhaan-linked)","Partnership","SLBC / MSME Commissionerate","SC12;SC13;SC05",[5,8,4,7,6,8,6,5,8,8],"Partnership","Rs 31,039 cr pending on Samadhaan nationally; Maharashtra concessional MSME credit Rs 4.64 lakh cr","Thane, Pune","SLBC convenor (Bank of Maharashtra)","Low"),
 ("O05","Industrial Cluster Shared Technology Platform (ERP-as-a-service)","Softlink Global","MIDC / estate associations","SC07;SC01",[7,7,4,7,6,8,6,5,9,6],"Existing capability (logistics ERP) + partners for MFG ERP","Clusters cannot afford enterprise software individually; RAMP prefers soft/digital interventions","Waluj, Ambad/Satpur, Shiroli","MIDC CEO / MASSIA / NIMA","Low"),
 ("O06","MSME Enterprise Software Voucher Programme","Public-sector project","MSME Commissionerate / Finance","SC16",[6,6,3,8,5,9,4,6,8,7],"Policy proposal","No state software-voucher scheme found; MIISP 2025 MSME policy still pending","Pilot: Pune division","Principal Secretary (Industries)","Low"),
 ("O07","District Industrial Intelligence Platform for DICs","Public-sector project","MSME Commissionerate / DICs","SC18",[6,7,5,6,7,8,7,6,7,6],"New build / partnership","District data (exports, CD ratio, DDP) is scattered; this dashboard itself shows the gaps","Nashik, Nagpur","MSME Commissionerate","Medium"),
 ("O08","Maharashtra MSME Digital Passport","New venture","MSME Commissionerate / Udyam","SC16",[5,6,4,7,5,9,4,6,7,6],"New build","Registration, ZED, credit and export readiness live in separate systems","Pune","MSME Commissionerate","Low"),
 ("O09","Customs & export documentation training for ODOP clusters","Softlink Academy","DGFT / DICs / EPCs","SC14",[9,7,5,5,9,6,9,7,5,6],"Existing capability","District Export Action Plans exist; documentation skills gap cited by RAMP training topics","Ratnagiri, Sindhudurg, Nashik","GM-DICs (names to verify)","Medium"),
 ("O10","Logistics MSME digitisation (forwarders, CHAs, transporters)","Softlink Global","Commissionerate of Services","SC16",[10,6,3,8,8,7,8,6,9,5],"Existing capability","MIISP 2025 makes logistics/warehousing an eligible services sector","Thane/Bhiwandi, Raigad (JNPA belt), Nagpur","Commissioner of Services","Medium"),
 ("O11","AI-enabled document processing for MSME lending","Partnership","Banks / SIDBI / NBFCs","SC05",[6,7,3,8,7,8,7,5,8,6],"Partnership","CGTMSE guarantees tripled FY23-FY25 (66k to 2.38 lakh); lender processing capacity is the bottleneck","Statewide","Lead banks (SLBC)","Low"),
 ("O12","RAMP Phase-out impact assessment & continuity platform","Public-sector project","MSSIDC","SC01",[5,7,6,5,7,6,7,5,4,6],"Consulting-led","MSSIDC plans an impact assessment in the final phase; programme ends March 2027","Statewide","MSSIDC MD","Medium"),
 ("O13","Women-led micro enterprise digital onboarding","Social impact","MSME Commissionerate / MAVIM","SC01;SC02",[5,7,5,4,7,8,7,6,4,9],"Partnership / CSR","30.67 lakh women-owned registrations; RAMP: 68% of covered MSMEs women-led","Vidarbha & Marathwada districts","MSME Commissionerate","Medium"),
 ("O14","Industrial Estate Digital Twin (utilities, occupancy, logistics)","New venture","MIDC","-",[4,6,3,6,4,7,3,4,7,5],"New build","Associations seek faster grievance redressal and delegation to MIDC regional offices (Sept 2026)","Butibori / Hingna","MIDC CEO","Low"),
 ("O15","ITI/polytechnic logistics & ERP curriculum module","Softlink Academy","Skill Development Dept / DVET","-",[9,6,5,5,8,8,7,7,6,7],"Existing capability","Skilling demand under RAMP (6,000 Recruit-Train-Deploy youth); logistics policy push","Pune, Nagpur, Chh. Sambhajinagar","Skill Development Department","Medium"),
]
PNAMES=["Alignment with existing capabilities","Demonstrated government or industry need","Availability of relevant funding","Commercial potential","Implementation feasibility","Scalability","Time to pilot","Competitive positioning","Recurring revenue potential","Economic and social impact"]
PWEIGHTS=[15,15,15,15,10,10,5,5,5,5]
opps=[]
for a,b,c,d,e,p,f,g,h,i,j in OPP:
    opps.append(dict(id=a,name=b,type=c,department=d,schemes=[x for x in e.split(";") if x!="-"],params=p,capability=f,
        evidence=g,pilot_district=h,first_contact=i,confidence=j,
        cost_note="Implementation cost not estimated - requires scoping. No government allocation is implied by a related scheme.",
        status="Analyst concept"))

data=dict(meta=dict(app="MAHA-MSME 360",version="1.0",research_cutoff=RETRIEVED,
   built="2026-12-06",note="Researched dataset. Values carry status, period and source. Missing values are null, never zero."),
   sources=sources,metrics=mets,registrations_by_year=registrations_by_year,interstate=interstate,interstate_note=interstate_note,
   districts=districts,divisions=list(DIV.keys()),estates=estates,audit=audit_rows,people=people_rows,positions=positions,
   institutions=institutions,schemes=schemes,money=money_rows,projects=projects,associations=associations,
   opportunities=opps,opp_params=PNAMES,opp_weights=PWEIGHTS)
json.dump(data,open(f"{OUT}/maha_msme_360_data.json","w"),indent=1,ensure_ascii=False)

def wcsv(name,rows,cols):
    with open(f"{OUT}/{name}.csv","w",newline="",encoding="utf-8") as f:
        w=csv.writer(f); w.writerow(cols)
        for r in rows: w.writerow([r.get(c) if not isinstance(r.get(c),(list,dict)) else json.dumps(r.get(c),ensure_ascii=False) for c in cols])
wcsv("districts",[dict(d,**{f"udyam_{k}":v for k,v in d["udyam_dec2023"].items() if k in("micro","small","medium","total")}) for d in districts],
     ["id","name","division","aliases","udyam_micro","udyam_small","udyam_medium","udyam_total","share_of_state_pct","small_medium_share_pct","odop"])
wcsv("state_metrics",mets,["id","label","value","unit","period","definition","status","source","note"])
wcsv("audit_previous_report",audit_rows,list(audit_rows[0].keys()))
wcsv("people",people_rows,["id","name","designation","kind","affiliation","level","status","source","note","email","email_note"])
wcsv("schemes",schemes,list(schemes[0].keys()))
wcsv("money",money_rows,list(money_rows[0].keys()))
wcsv("projects",projects,list(projects[0].keys()))
wcsv("sources",sources,list(sources[0].keys()))
wcsv("opportunities",opps,["id","name","type","department","capability","pilot_district","first_contact","confidence","evidence"])
print("ok", len(districts), len(people_rows), len(schemes), len(opps))
