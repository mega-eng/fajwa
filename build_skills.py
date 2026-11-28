# Builds skills.json — a curated tech-skills taxonomy (not ESCO).
# Line format: id | Display name | category | aliases (comma-separated, EN + AR)
import json, sys

RAW = """
python|Python|Programming|python3,py,بايثون,بايثن
java|Java|Programming|جافا
javascript|JavaScript|Programming|js,ecmascript,جافاسكربت,جافا سكربت
typescript|TypeScript|Programming|ts,تايب سكربت
c|C|Programming|c language,لغة سي
cpp|C++|Programming|cpp,c plus plus,سي بلس بلس
csharp|C#|Programming|c sharp,csharp,سي شارب
go|Go|Programming|golang
rust|Rust|Programming|
kotlin|Kotlin|Programming|كوتلن
swift|Swift|Programming|سويفت
php|PHP|Programming|
ruby|Ruby|Programming|
r|R|Programming|r language,r programming,لغة ار
matlab|MATLAB|Programming|ماتلاب
scala|Scala|Programming|
bash|Bash / Shell scripting|Programming|shell,shell scripting,bash scripting,سكربتات الشل
sql|SQL|Data|structured query language,استعلامات sql,قواعد البيانات sql
html|HTML|Web|html5
css|CSS|Web|css3,tailwind css
react|React|Web|reactjs,react.js,رياكت
nextjs|Next.js|Web|nextjs,next js
angular|Angular|Web|angularjs
vue|Vue.js|Web|vue,vuejs
nodejs|Node.js|Web|node,nodejs,نود
express|Express.js|Web|express,expressjs
django|Django|Web|جانغو
flask|Flask|Web|فلاسك
fastapi|FastAPI|Web|fast api
spring|Spring Boot|Web|spring,springboot
dotnet|.NET|Web|dotnet,asp.net,dot net
rest|REST APIs|Web|rest,restful,restful apis,rest api,api development,واجهات برمجة التطبيقات,واجهات api
graphql|GraphQL|Web|
websockets|WebSockets|Web|websocket
microservices|Microservices|Architecture|micro services,الخدمات المصغرة
systemdesign|System design|Architecture|software architecture,تصميم الأنظمة,هندسة البرمجيات
oop|Object-oriented programming|Programming|oop,object oriented,البرمجة الكائنية
dsa|Data structures & algorithms|Programming|data structures,algorithms,هياكل البيانات,الخوارزميات
git|Git|Tools|version control,source control,التحكم بالإصدارات,جيت
github|GitHub|Tools|جيت هب
gitlab|GitLab|Tools|
linux|Linux|Systems|unix,ubuntu,centos,red hat,لينكس
windowsserver|Windows Server|Systems|
docker|Docker|DevOps|containers,containerization,حاويات,دوكر
kubernetes|Kubernetes|DevOps|k8s,كوبرنيتس
cicd|CI/CD|DevOps|ci cd,continuous integration,continuous delivery,github actions,jenkins,التكامل المستمر
terraform|Terraform|DevOps|infrastructure as code,iac
ansible|Ansible|DevOps|
aws|AWS|Cloud|amazon web services,ec2,s3,lambda,sagemaker,امازون ويب سيرفسز
azure|Microsoft Azure|Cloud|azure,ازور
gcp|Google Cloud|Cloud|gcp,google cloud platform,vertex ai,bigquery
huaweicloud|Huawei Cloud|Cloud|
cloud|Cloud computing|Cloud|cloud,الحوسبة السحابية,السحابة
serverless|Serverless|Cloud|
postgres|PostgreSQL|Data|postgres,postgresql
mysql|MySQL|Data|
sqlserver|SQL Server|Data|mssql,microsoft sql server
oracle|Oracle Database|Data|oracle db
mongodb|MongoDB|Data|mongo
redis|Redis|Data|
sqlite|SQLite|Data|
elasticsearch|Elasticsearch|Data|elastic,elk
vectordb|Vector databases|AI|vector database,vector store,pinecone,weaviate,qdrant,chroma,chromadb,milvus,faiss,pgvector,قواعد بيانات المتجهات
spark|Apache Spark|Data|spark,pyspark
hadoop|Hadoop|Data|
kafka|Apache Kafka|Data|kafka
airflow|Apache Airflow|Data|airflow
etl|ETL / data pipelines|Data|etl,elt,data pipeline,data pipelines,data engineering,هندسة البيانات,خطوط البيانات
datawarehouse|Data warehousing|Data|data warehouse,snowflake,redshift,مستودعات البيانات
pandas|pandas|Data|بانداز
numpy|NumPy|Data|نمباي
dataanalysis|Data analysis|Data|data analytics,analytics,تحليل البيانات
datacleaning|Data cleaning & preprocessing|Data|data cleaning,data preprocessing,preprocessing,data wrangling,تنظيف البيانات,معالجة البيانات
datacollection|Data collection|Data|web scraping,scraping,data labeling,data annotation,جمع البيانات,توسيم البيانات
dataviz|Data visualization|Data|visualization,matplotlib,seaborn,plotly,تصوير البيانات,عرض البيانات
powerbi|Power BI|Data|powerbi,باور بي اي
tableau|Tableau|Data|
excel|Microsoft Excel|Data|excel,spreadsheets,اكسل,إكسل
statistics|Statistics|Data|statistical analysis,probability,hypothesis testing,a/b testing,الإحصاء,الاحصاء
ml|Machine learning|AI|machine learning,ml,تعلم الآلة,تعلم الاله,التعلم الآلي,التعلم الالي
dl|Deep learning|AI|deep learning,neural networks,التعلم العميق,الشبكات العصبية
supervised|Supervised learning|AI|classification,regression,التصنيف,الانحدار
unsupervised|Unsupervised learning|AI|clustering,k-means,dimensionality reduction,pca,التجميع
featureeng|Feature engineering|AI|feature extraction,feature selection,هندسة الخصائص,هندسة الميزات
modeleval|Model evaluation|AI|evaluation metrics,cross-validation,cross validation,model validation,تقييم النماذج
ensembles|Gradient boosting & ensembles|AI|xgboost,lightgbm,catboost,gradient boosting,random forest,ensemble,ensemble learning
sklearn|scikit-learn|AI|sklearn,scikit learn,سايكت ليرن
pytorch|PyTorch|AI|torch,باي تورش
tensorflow|TensorFlow|AI|tf,keras,تنسرفلو,تنسر فلو
jax|JAX|AI|
huggingface|Hugging Face|AI|hugging face,huggingface,transformers library,هاقنق فيس
cv|Computer vision|AI|computer vision,image processing,image classification,object detection,segmentation,الرؤية الحاسوبية,معالجة الصور
opencv|OpenCV|AI|open cv
yolo|YOLO|AI|yolov8,yolov5,ultralytics
nlp|Natural language processing|AI|nlp,natural language processing,text classification,named entity recognition,ner,معالجة اللغات الطبيعية,معالجة اللغة الطبيعية
arabicnlp|Arabic NLP|AI|arabic nlp,arabic language processing,arabic dialects,معالجة اللغة العربية,اللهجات العربية
speech|Speech recognition|AI|asr,speech to text,whisper,التعرف على الكلام,تحويل الصوت لنص
transformers|Transformer models|AI|transformer,transformers,bert,vit,attention,المحولات
llm|Large language models|AI|llm,llms,large language model,large language models,gpt,llama,gemini,claude,النماذج اللغوية الكبيرة,نماذج اللغة الكبيرة
genai|Generative AI|AI|generative ai,gen ai,genai,الذكاء الاصطناعي التوليدي
prompteng|Prompt engineering|AI|prompt engineering,prompting,هندسة الأوامر,هندسة البرومبت
rag|Retrieval-augmented generation|AI|rag,retrieval augmented generation,retrieval-augmented generation,التوليد المعزز بالاسترجاع
embeddings|Embeddings & semantic search|AI|embeddings,semantic search,vector search,dense retrieval,البحث الدلالي,التضمينات
ir|Information retrieval|AI|information retrieval,bm25,search ranking,reranking,الاسترجاع,استرجاع المعلومات
finetuning|LLM fine-tuning|AI|fine-tuning,fine tuning,finetuning,lora,qlora,peft,rlhf,ضبط النماذج
agents|AI agents & tool use|AI|ai agents,agents,agentic,tool use,function calling,langgraph,الوكلاء الأذكياء
langchain|LangChain|AI|langchain,llamaindex,llama index
llmeval|LLM evaluation|AI|llm evaluation,hallucination,guardrails,ragas,تقييم النماذج اللغوية
mlops|MLOps|AI|mlops,ml ops,model deployment,model serving,model monitoring,نشر النماذج
mlflow|MLflow|AI|mlflow,weights & biases,wandb,experiment tracking
onnx|Model optimization|AI|onnx,quantization,tensorrt,model compression,تحسين النماذج
recsys|Recommender systems|AI|recommendation systems,recommender,أنظمة التوصية
timeseries|Time series forecasting|AI|time series,forecasting,التنبؤ,السلاسل الزمنية
rl|Reinforcement learning|AI|reinforcement learning,التعلم المعزز
gradio|Gradio / Streamlit|AI|gradio,streamlit
jupyter|Jupyter|Tools|jupyter notebook,notebooks,colab,google colab,kaggle
cybersecurity|Cybersecurity|Security|security,information security,الأمن السيبراني,امن المعلومات,أمن المعلومات
netsec|Network security|Security|network security,firewalls,ids,ips,intrusion detection,snort,أمن الشبكات
soc|SOC operations|Security|soc,siem,splunk,qradar,security monitoring,incident response,مركز العمليات الأمنية
pentest|Penetration testing|Security|penetration testing,ethical hacking,vulnerability assessment,اختبار الاختراق
grc|GRC & compliance|Security|grc,governance risk compliance,iso 27001,nca ecc,الحوكمة والامتثال
iam|Identity & access management|Security|iam,active directory,sso,oauth
cryptography|Cryptography|Security|encryption,التشفير
networking|Computer networking|Systems|networking,tcp/ip,routing,switching,ccna,datacom,الشبكات,شبكات الحاسب
virtualization|Virtualization|Systems|vmware,hyper-v,virtual machines,الافتراضية
embedded|Embedded systems|Systems|embedded,microcontrollers,arduino,raspberry pi,الأنظمة المدمجة
iot|Internet of Things|Systems|iot,internet of things,إنترنت الأشياء
robotics|Robotics|Systems|ros,الروبوتات
fpga|FPGA / digital design|Systems|fpga,vhdl,verilog,digital design
mobile|Mobile development|Mobile|mobile development,android,ios,تطبيقات الجوال
flutter|Flutter|Mobile|dart,فلاتر
reactnative|React Native|Mobile|react native
uiux|UI/UX design|Design|ui/ux,ux,ui design,figma,user experience,تجربة المستخدم
testing|Software testing|Engineering|unit testing,pytest,jest,qa,automated testing,اختبار البرمجيات
agile|Agile / Scrum|Engineering|agile,scrum,jira,kanban,اجايل,سكرم
pm|Project management|Business|project management,pmp,إدارة المشاريع
documentation|Technical documentation|Engineering|technical writing,documentation,التوثيق
english|English|Language|english language,fluent english,اللغة الإنجليزية,الانجليزية,الإنجليزية
arabic|Arabic|Language|arabic language,اللغة العربية
communication|Communication|Soft|communication skills,التواصل,مهارات التواصل
teamwork|Teamwork|Soft|team player,collaboration,العمل الجماعي,العمل ضمن فريق
problemsolving|Problem solving|Soft|problem-solving,analytical thinking,critical thinking,حل المشكلات,التفكير التحليلي
presentation|Presentation skills|Soft|presenting,public speaking,العرض والتقديم
leadership|Leadership|Soft|team lead,القيادة
stakeholder|Stakeholder management|Soft|stakeholders,client communication,التعامل مع العملاء
"""

def build():
    out, seen = [], set()
    for line in RAW.strip().splitlines():
        parts = [p.strip() for p in line.split("|")]
        if len(parts) != 4:
            sys.exit("bad line: " + line)
        sid, name, cat, al = parts
        if sid in seen:
            sys.exit("dup id: " + sid)
        seen.add(sid)
        aliases = [a.strip() for a in al.split(",") if a.strip()]
        out.append({"id": sid, "name": name, "cat": cat, "aliases": aliases})
    return out

if __name__ == "__main__":
    skills = build()
    json.dump(skills, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(skills), "skills")
