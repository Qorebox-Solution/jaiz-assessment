const AREAS = [
  {
    id: 'digital-strategy',
    name: 'Digital Strategy & Vision',
    icon: '🎯',
    questions: [
      {
        id: 'ds1',
        text: 'How well defined is your digital transformation strategy?',
        options: [
          { level: 1, text: 'No formal digital strategy exists. Digital initiatives are ad-hoc and uncoordinated.' },
          { level: 2, text: 'Some digital goals exist but are not formally documented or communicated across the organisation.' },
          { level: 3, text: 'A documented digital strategy exists with clear objectives, aligned to overall business goals.' },
          { level: 4, text: 'Digital strategy is actively managed with KPIs, regular reviews, and cross-departmental alignment.' },
          { level: 5, text: 'Digital strategy is fully embedded in corporate strategy, continuously evolving with market trends and innovation.' }
        ]
      },
      {
        id: 'ds2',
        text: 'How does leadership engage with digital transformation?',
        options: [
          { level: 1, text: 'Leadership has limited awareness or involvement in digital initiatives.' },
          { level: 2, text: 'Some leaders champion digital projects but engagement is inconsistent.' },
          { level: 3, text: 'Leadership actively sponsors digital initiatives with dedicated roles and budgets.' },
          { level: 4, text: 'Digital transformation is a standing board agenda item with executive ownership.' },
          { level: 5, text: 'The MD and all EDs personally drive digital culture, with transformation embedded in every department\'s goals.' }
        ]
      },
      {
        id: 'ds3',
        text: 'How is digital investment prioritised and funded?',
        options: [
          { level: 1, text: 'No dedicated digital budget. Spending is reactive and project-by-project.' },
          { level: 2, text: 'Some budget allocated to digital but decisions are siloed within departments.' },
          { level: 3, text: 'A dedicated digital budget exists with a formal business case process for new investments.' },
          { level: 4, text: 'Investment decisions are data-driven with portfolio management and ROI tracking.' },
          { level: 5, text: 'Dynamic funding model that rapidly reallocates resources to highest-impact digital opportunities.' }
        ]
      },
      {
        id: 'ds4',
        text: 'How well does the organisation track digital transformation progress?',
        options: [
          { level: 1, text: 'No formal tracking of digital initiatives or their outcomes.' },
          { level: 2, text: 'Basic project tracking exists but outcomes and impact are not systematically measured.' },
          { level: 3, text: 'Digital KPIs are defined and regularly reported to management.' },
          { level: 4, text: 'Real-time dashboards track digital maturity with benchmarking against industry peers.' },
          { level: 5, text: 'Predictive analytics guide strategy adjustments, with continuous improvement cycles.' }
        ]
      },
      {
        id: 'ds5',
        text: 'How aligned is digital strategy across departments?',
        options: [
          { level: 1, text: 'Each department operates independently with no shared digital vision.' },
          { level: 2, text: 'Some departments collaborate on digital projects but alignment is informal.' },
          { level: 3, text: 'Cross-departmental digital roadmap exists with shared priorities.' },
          { level: 4, text: 'Integrated digital planning with shared platforms, data, and goals across departments.' },
          { level: 5, text: 'Seamless digital ecosystem where all departments co-create and share digital capabilities.' }
        ]
      }
    ]
  },
  {
    id: 'data-analytics',
    name: 'Data Management & Analytics',
    icon: '📊',
    questions: [
      {
        id: 'da1',
        text: 'How mature is your data governance framework?',
        options: [
          { level: 1, text: 'No formal data governance. Data quality is unknown and inconsistent.' },
          { level: 2, text: 'Basic data policies exist but are not consistently enforced across the organisation.' },
          { level: 3, text: 'Formal data governance with defined ownership, quality standards, and compliance processes.' },
          { level: 4, text: 'Automated data quality monitoring with stewardship roles across all departments.' },
          { level: 5, text: 'Enterprise-wide data governance with real-time quality assurance and self-service data catalogues.' }
        ]
      },
      {
        id: 'da2',
        text: 'How does the organisation use data for decision-making?',
        options: [
          { level: 1, text: 'Decisions are primarily based on intuition and experience, not data.' },
          { level: 2, text: 'Basic reporting exists but data is often outdated or incomplete for key decisions.' },
          { level: 3, text: 'Regular data-driven reports inform operational and tactical decisions.' },
          { level: 4, text: 'Advanced analytics (trends, segmentation, forecasting) guide strategic decisions.' },
          { level: 5, text: 'Real-time predictive and prescriptive analytics embedded in all decision-making processes.' }
        ]
      },
      {
        id: 'da3',
        text: 'How integrated are your data systems across the bank?',
        options: [
          { level: 1, text: 'Data is siloed in separate systems with no integration between departments.' },
          { level: 2, text: 'Some data sharing between systems but significant manual effort required.' },
          { level: 3, text: 'Key systems are integrated with a central data warehouse or data lake.' },
          { level: 4, text: 'Real-time data integration across most systems with APIs and middleware.' },
          { level: 5, text: 'Unified data platform with seamless real-time data flow across all systems and partners.' }
        ]
      },
      {
        id: 'da4',
        text: 'How accessible is data to staff who need it?',
        options: [
          { level: 1, text: 'Most staff cannot access the data they need. IT handles all data requests.' },
          { level: 2, text: 'Some teams have direct access to data but tools are limited and training is minimal.' },
          { level: 3, text: 'Self-service BI tools available to key teams with training and support.' },
          { level: 4, text: 'Widespread self-service analytics with data literacy programmes across the organisation.' },
          { level: 5, text: 'Data democratisation: all staff can access, analyse, and act on relevant data securely.' }
        ]
      },
      {
        id: 'da5',
        text: 'How well does the bank leverage customer data?',
        options: [
          { level: 1, text: 'Customer data is fragmented. No single view of the customer exists.' },
          { level: 2, text: 'Basic customer records exist but profiles are incomplete and not unified.' },
          { level: 3, text: 'Unified customer profiles with 360-degree views available to frontline staff.' },
          { level: 4, text: 'Customer data drives personalised products, services, and communications.' },
          { level: 5, text: 'AI-powered customer insights predict needs, enable hyper-personalisation, and drive retention.' }
        ]
      }
    ]
  },
  {
    id: 'customer-experience',
    name: 'Customer Digital Experience',
    icon: '👥',
    questions: [
      {
        id: 'cx1',
        text: 'How mature are your digital banking channels (mobile app, internet banking)?',
        options: [
          { level: 1, text: 'No or very basic digital channels. Most services require branch visits.' },
          { level: 2, text: 'Basic mobile/internet banking exists but with limited functionality.' },
          { level: 3, text: 'Full-featured digital channels covering most common transactions and services.' },
          { level: 4, text: 'Digital channels offer advanced features (budgeting tools, investment, chat support) with high adoption.' },
          { level: 5, text: 'Industry-leading digital experience with AI assistants, biometric authentication, and seamless omnichannel journeys.' }
        ]
      },
      {
        id: 'cx2',
        text: 'How does the bank gather and act on customer digital feedback?',
        options: [
          { level: 1, text: 'No systematic collection of digital customer feedback.' },
          { level: 2, text: 'Basic surveys or feedback forms exist but insights are rarely acted upon.' },
          { level: 3, text: 'Regular feedback collection with structured analysis and action plans.' },
          { level: 4, text: 'Real-time feedback loops with NPS/CSAT tracking that directly influence product roadmaps.' },
          { level: 5, text: 'AI-driven sentiment analysis across all channels, with automated response and continuous improvement.' }
        ]
      },
      {
        id: 'cx3',
        text: 'How personalised is the customer digital experience?',
        options: [
          { level: 1, text: 'All customers see the same generic digital experience.' },
          { level: 2, text: 'Basic segmentation (e.g. retail vs corporate) but limited personalisation.' },
          { level: 3, text: 'Product recommendations and content tailored based on customer segments and behaviour.' },
          { level: 4, text: 'Dynamic personalisation driven by real-time customer data and preferences.' },
          { level: 5, text: 'Hyper-personalised experiences across all touchpoints, powered by AI and predictive models.' }
        ]
      },
      {
        id: 'cx4',
        text: 'How well does the bank support customers across multiple channels?',
        options: [
          { level: 1, text: 'Channels operate independently. Customers must restart interactions when switching channels.' },
          { level: 2, text: 'Some channel linking exists but experience is inconsistent across touchpoints.' },
          { level: 3, text: 'Key channels are integrated. Customers can start in one and continue in another.' },
          { level: 4, text: 'Seamless omnichannel experience with unified customer context across all touchpoints.' },
          { level: 5, text: 'Proactive omnichannel engagement where the bank anticipates and routes to the best channel.' }
        ]
      },
      {
        id: 'cx5',
        text: 'How digitised is the customer onboarding process?',
        options: [
          { level: 1, text: 'Onboarding is fully paper-based requiring multiple branch visits.' },
          { level: 2, text: 'Some forms are digital but the process still requires physical documentation and visits.' },
          { level: 3, text: 'End-to-end digital onboarding available with e-KYC and digital document submission.' },
          { level: 4, text: 'Instant digital account opening with biometric verification and automated compliance checks.' },
          { level: 5, text: 'AI-powered onboarding that adapts to customer type, pre-fills data, and suggests suitable products.' }
        ]
      }
    ]
  },
  {
    id: 'process-automation',
    name: 'Process Automation & Workflow',
    icon: '⚙️',
    questions: [
      {
        id: 'pa1',
        text: 'How automated are core banking operations (account processing, transactions)?',
        options: [
          { level: 1, text: 'Most processes are manual with heavy reliance on paper and spreadsheets.' },
          { level: 2, text: 'Some core processes are digitised but significant manual intervention is still required.' },
          { level: 3, text: 'Key processes are automated with workflow management systems in place.' },
          { level: 4, text: 'End-to-end automation of most operations with exception-based human intervention.' },
          { level: 5, text: 'Intelligent automation with AI/ML optimising processes and self-healing systems.' }
        ]
      },
      {
        id: 'pa2',
        text: 'How mature is the use of RPA (Robotic Process Automation) in the bank?',
        options: [
          { level: 1, text: 'No RPA in use. The concept is not explored.' },
          { level: 2, text: 'RPA pilots exist in one or two areas but have not scaled.' },
          { level: 3, text: 'RPA deployed across several departments with a dedicated team managing bots.' },
          { level: 4, text: 'Enterprise RPA programme with governance, monitoring, and continuous expansion.' },
          { level: 5, text: 'Intelligent automation combining RPA with AI for complex decision-making and unstructured data.' }
        ]
      },
      {
        id: 'pa3',
        text: 'How digitised are internal approval and workflow processes?',
        options: [
          { level: 1, text: 'Approvals are paper-based with physical signatures and routing.' },
          { level: 2, text: 'Email-based approvals exist but no structured workflow system.' },
          { level: 3, text: 'Digital workflow systems handle most approvals with audit trails.' },
          { level: 4, text: 'Automated routing with SLA tracking, escalation, and mobile approvals.' },
          { level: 5, text: 'AI-powered workflows that predict bottlenecks, auto-route, and suggest optimisations.' }
        ]
      },
      {
        id: 'pa4',
        text: 'How well does the bank manage and optimise its business processes?',
        options: [
          { level: 1, text: 'Processes are undocumented and vary by individual or branch.' },
          { level: 2, text: 'Key processes are documented but not regularly reviewed or optimised.' },
          { level: 3, text: 'Process mapping and regular reviews are conducted with improvement targets.' },
          { level: 4, text: 'Process mining tools identify inefficiencies with data-driven optimisation.' },
          { level: 5, text: 'Continuous process improvement with real-time monitoring and AI-driven optimisation.' }
        ]
      },
      {
        id: 'pa5',
        text: 'How integrated are front-office and back-office systems?',
        options: [
          { level: 1, text: 'Front and back office operate on separate, disconnected systems.' },
          { level: 2, text: 'Some integration exists but staff frequently re-enter data across systems.' },
          { level: 3, text: 'Key systems are integrated with straight-through processing for common transactions.' },
          { level: 4, text: 'Near-complete integration with real-time data flow and minimal manual handoffs.' },
          { level: 5, text: 'Fully unified platform with seamless orchestration across all front and back-office functions.' }
        ]
      }
    ]
  },
  {
    id: 'ai-ml',
    name: 'AI & Machine Learning Adoption',
    icon: '🤖',
    questions: [
      {
        id: 'ai1',
        text: 'What is the current state of AI adoption in the bank?',
        options: [
          { level: 1, text: 'No AI initiatives. Limited awareness of AI potential in banking.' },
          { level: 2, text: 'Exploring AI use cases. Some proof-of-concept projects under way.' },
          { level: 3, text: 'AI deployed in production for specific use cases (e.g. fraud detection, chatbots).' },
          { level: 4, text: 'Multiple AI solutions in production with a dedicated AI/ML team and governance.' },
          { level: 5, text: 'AI is core to operations with organisation-wide adoption, continuous learning, and innovation.' }
        ]
      },
      {
        id: 'ai2',
        text: 'How does the bank approach AI governance and ethics?',
        options: [
          { level: 1, text: 'No AI governance framework or ethical guidelines.' },
          { level: 2, text: 'Informal awareness of AI ethics but no formal policies.' },
          { level: 3, text: 'AI governance framework with ethical guidelines, bias monitoring, and Shariah compliance review.' },
          { level: 4, text: 'Comprehensive AI governance with model risk management, explainability, and regular audits.' },
          { level: 5, text: 'Industry-leading AI ethics programme with transparency, fairness, and regulatory engagement.' }
        ]
      },
      {
        id: 'ai3',
        text: 'How mature is the bank\'s use of AI in customer interactions?',
        options: [
          { level: 1, text: 'No AI in customer-facing processes.' },
          { level: 2, text: 'Basic chatbot or FAQ automation with limited capabilities.' },
          { level: 3, text: 'AI-powered customer service (chatbots, virtual assistants) handling common queries.' },
          { level: 4, text: 'AI drives personalised recommendations, proactive service, and sentiment analysis.' },
          { level: 5, text: 'AI concierge providing end-to-end customer journey support with human-like interactions.' }
        ]
      },
      {
        id: 'ai4',
        text: 'How well does the bank use AI for risk and compliance?',
        options: [
          { level: 1, text: 'Risk and compliance processes are entirely manual or rule-based.' },
          { level: 2, text: 'Some automated rules but no machine learning in risk assessment.' },
          { level: 3, text: 'ML models deployed for fraud detection or credit scoring.' },
          { level: 4, text: 'AI-driven risk management across multiple domains with model monitoring.' },
          { level: 5, text: 'Real-time AI risk intelligence with predictive models for emerging threats and regulatory changes.' }
        ]
      },
      {
        id: 'ai5',
        text: 'How prepared is the bank\'s data infrastructure for AI/ML workloads?',
        options: [
          { level: 1, text: 'Data infrastructure cannot support AI/ML workloads. No suitable compute or storage.' },
          { level: 2, text: 'Basic cloud or on-prem resources available but not optimised for AI/ML.' },
          { level: 3, text: 'Dedicated AI/ML infrastructure with appropriate compute, storage, and development environments.' },
          { level: 4, text: 'MLOps pipeline with model versioning, automated training, and deployment capabilities.' },
          { level: 5, text: 'Enterprise AI platform with feature stores, model marketplace, and automated ML lifecycle.' }
        ]
      }
    ]
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity & Digital Risk',
    icon: '🔒',
    questions: [
      {
        id: 'cs1',
        text: 'How mature is the bank\'s cybersecurity programme?',
        options: [
          { level: 1, text: 'Basic antivirus and firewall only. No formal cybersecurity programme.' },
          { level: 2, text: 'Some security controls in place but no comprehensive framework or dedicated team.' },
          { level: 3, text: 'Formal cybersecurity programme aligned with standards (ISO 27001, NIST) with a dedicated team.' },
          { level: 4, text: 'Advanced security operations centre (SOC) with threat intelligence and incident response.' },
          { level: 5, text: 'AI-powered security with predictive threat detection, zero-trust architecture, and continuous red-teaming.' }
        ]
      },
      {
        id: 'cs2',
        text: 'How does the bank handle identity and access management?',
        options: [
          { level: 1, text: 'Basic password-based access with manual provisioning and limited controls.' },
          { level: 2, text: 'Role-based access exists but reviews are infrequent and inconsistent.' },
          { level: 3, text: 'Centralised IAM with MFA, regular access reviews, and automated provisioning.' },
          { level: 4, text: 'Privileged access management with just-in-time access and behavioural analytics.' },
          { level: 5, text: 'Zero-trust identity framework with continuous authentication and AI-driven anomaly detection.' }
        ]
      },
      {
        id: 'cs3',
        text: 'How prepared is the bank for cyber incidents?',
        options: [
          { level: 1, text: 'No incident response plan. Reactive approach to security events.' },
          { level: 2, text: 'Basic incident response plan exists but is untested and not regularly updated.' },
          { level: 3, text: 'Documented and tested incident response plan with regular drills and tabletop exercises.' },
          { level: 4, text: 'Automated incident detection and response with SOAR capabilities and 24/7 monitoring.' },
          { level: 5, text: 'AI-augmented threat hunting with automated containment and continuous simulation exercises.' }
        ]
      },
      {
        id: 'cs4',
        text: 'How mature is cyber risk awareness across the organisation?',
        options: [
          { level: 1, text: 'No formal security awareness training. Staff are unaware of cyber risks.' },
          { level: 2, text: 'Annual security awareness training but engagement and retention are low.' },
          { level: 3, text: 'Regular training with phishing simulations and role-specific security content.' },
          { level: 4, text: 'Continuous security culture programme with gamification and measurable behaviour change.' },
          { level: 5, text: 'Security-first culture where every employee is an active part of the defence strategy.' }
        ]
      },
      {
        id: 'cs5',
        text: 'How well does the bank manage third-party cyber risks?',
        options: [
          { level: 1, text: 'No formal third-party risk assessment for vendors or partners.' },
          { level: 2, text: 'Basic vendor questionnaires but no ongoing monitoring of third-party risks.' },
          { level: 3, text: 'Formal third-party risk management with security assessments and contractual requirements.' },
          { level: 4, text: 'Continuous monitoring of third-party security posture with automated risk scoring.' },
          { level: 5, text: 'Integrated supply chain security with real-time threat intelligence and collaborative defence.' }
        ]
      }
    ]
  },
  {
    id: 'digital-skills',
    name: 'Digital Skills & Talent',
    icon: '🎓',
    questions: [
      {
        id: 'sk1',
        text: 'How well does the bank attract and retain digital talent?',
        options: [
          { level: 1, text: 'Difficulty attracting digital talent. No specific digital hiring strategy.' },
          { level: 2, text: 'Some digital roles exist but competition for talent is a major challenge.' },
          { level: 3, text: 'Active digital hiring strategy with competitive packages and clear career paths.' },
          { level: 4, text: 'Strong digital talent brand with partnerships (universities, tech communities) and internal mobility.' },
          { level: 5, text: 'Industry-leading digital employer brand with global talent pipeline and innovation labs.' }
        ]
      },
      {
        id: 'sk2',
        text: 'How mature is digital skills training across the organisation?',
        options: [
          { level: 1, text: 'No digital skills training programme. Learning is left to individuals.' },
          { level: 2, text: 'Ad-hoc training available but not aligned to business needs or career development.' },
          { level: 3, text: 'Structured digital skills programme with learning paths for different roles.' },
          { level: 4, text: 'Personalised learning journeys with assessments, certifications, and on-the-job application.' },
          { level: 5, text: 'AI-powered learning platform with adaptive content, skills mapping, and continuous upskilling.' }
        ]
      },
      {
        id: 'sk3',
        text: 'How digitally literate is the leadership team?',
        options: [
          { level: 1, text: 'Leadership has limited understanding of digital technologies and their potential.' },
          { level: 2, text: 'Some leaders are digitally aware but most rely on IT teams for digital decisions.' },
          { level: 3, text: 'Leadership team has completed digital literacy programmes and can engage in digital discussions.' },
          { level: 4, text: 'Leaders actively use data and digital tools in their decision-making.' },
          { level: 5, text: 'Leadership team are digital champions who drive innovation and can evaluate emerging technologies.' }
        ]
      },
      {
        id: 'sk4',
        text: 'How well does the bank support digital experimentation and learning?',
        options: [
          { level: 1, text: 'No time or resources allocated for digital experimentation.' },
          { level: 2, text: 'Some teams experiment informally but there is no structured support.' },
          { level: 3, text: 'Innovation time, hackathons, or labs are available for digital experimentation.' },
          { level: 4, text: 'Formal innovation programme with funding, mentorship, and fast-track to production.' },
          { level: 5, text: 'Culture of continuous experimentation with rapid prototyping and fail-fast learning embedded.' }
        ]
      },
      {
        id: 'sk5',
        text: 'How well does the bank understand and develop AI-specific skills?',
        options: [
          { level: 1, text: 'No AI skills or awareness across the organisation.' },
          { level: 2, text: 'Basic AI awareness exists but no hands-on skills beyond IT specialists.' },
          { level: 3, text: 'AI training available for key roles. Some citizen data scientists emerging.' },
          { level: 4, text: 'Dedicated AI team with cross-functional AI literacy programmes.' },
          { level: 5, text: 'Organisation-wide AI fluency with business teams able to define and evaluate AI solutions.' }
        ]
      }
    ]
  },
  {
    id: 'digital-culture',
    name: 'Digital Culture & Change Management',
    icon: '🌱',
    questions: [
      {
        id: 'dc1',
        text: 'How receptive is the organisation to digital change?',
        options: [
          { level: 1, text: 'Strong resistance to change. "We\'ve always done it this way" mindset prevails.' },
          { level: 2, text: 'Some openness to change but adoption of new tools and processes is slow.' },
          { level: 3, text: 'Generally receptive to change with structured change management for major initiatives.' },
          { level: 4, text: 'Change-positive culture with digital champions across departments driving adoption.' },
          { level: 5, text: 'Change is embraced as constant. Staff actively seek out and advocate for digital improvements.' }
        ]
      },
      {
        id: 'dc2',
        text: 'How mature is the bank\'s change management approach for digital projects?',
        options: [
          { level: 1, text: 'No formal change management. New systems are deployed with minimal preparation.' },
          { level: 2, text: 'Basic communications and training for new systems but no structured methodology.' },
          { level: 3, text: 'Formal change management framework with stakeholder engagement and training plans.' },
          { level: 4, text: 'Change management embedded in all digital projects with adoption metrics and feedback loops.' },
          { level: 5, text: 'Continuous change capability with agile deployment, rapid adoption, and organisational learning.' }
        ]
      },
      {
        id: 'dc3',
        text: 'How agile is the organisation in responding to digital opportunities?',
        options: [
          { level: 1, text: 'Rigid, hierarchical decision-making. New ideas take months to get approval.' },
          { level: 2, text: 'Some flexibility exists but bureaucracy slows digital response times.' },
          { level: 3, text: 'Agile methodologies adopted in IT/digital teams. Faster time-to-market for digital solutions.' },
          { level: 4, text: 'Agile practices spread across the organisation with cross-functional squads.' },
          { level: 5, text: 'Organisation-wide agility with empowered teams, rapid decision-making, and continuous delivery.' }
        ]
      },
      {
        id: 'dc4',
        text: 'How well does the bank collaborate digitally across departments?',
        options: [
          { level: 1, text: 'Departments work in silos. Collaboration is primarily through meetings and email.' },
          { level: 2, text: 'Some collaboration tools exist (e.g. shared drives) but usage is inconsistent.' },
          { level: 3, text: 'Digital collaboration platforms (Teams, Slack) widely adopted with shared workspaces.' },
          { level: 4, text: 'Cross-functional digital collaboration is the norm with integrated project management.' },
          { level: 5, text: 'Seamless digital collaboration ecosystem with knowledge sharing and collective intelligence.' }
        ]
      },
      {
        id: 'dc5',
        text: 'How well does the bank manage digital knowledge and institutional memory?',
        options: [
          { level: 1, text: 'Knowledge is in people\'s heads. When staff leave, knowledge is lost.' },
          { level: 2, text: 'Some documentation exists but is scattered and not easily searchable.' },
          { level: 3, text: 'Central knowledge management system with structured documentation and search.' },
          { level: 4, text: 'Active knowledge sharing culture with wikis, communities of practice, and mentoring.' },
          { level: 5, text: 'AI-powered knowledge management with intelligent search, automated documentation, and learning recommendations.' }
        ]
      }
    ]
  },
  {
    id: 'tech-infrastructure',
    name: 'Technology Infrastructure & Cloud',
    icon: '☁️',
    questions: [
      {
        id: 'ti1',
        text: 'What is the state of the bank\'s core banking system?',
        options: [
          { level: 1, text: 'Legacy core banking system with limited digital capabilities and high maintenance costs.' },
          { level: 2, text: 'Core system functions adequately but is a bottleneck for digital innovation.' },
          { level: 3, text: 'Core system modernisation under way or recently completed with API exposure.' },
          { level: 4, text: 'Modern core banking with microservices architecture and real-time processing.' },
          { level: 5, text: 'Cloud-native, composable core banking that enables rapid product innovation.' }
        ]
      },
      {
        id: 'ti2',
        text: 'How mature is the bank\'s cloud adoption?',
        options: [
          { level: 1, text: 'No cloud adoption. All infrastructure is on-premises.' },
          { level: 2, text: 'Initial cloud exploration or small workloads migrated to cloud.' },
          { level: 3, text: 'Hybrid cloud strategy with key workloads migrated and cloud governance in place.' },
          { level: 4, text: 'Cloud-first approach with most new workloads deployed natively in the cloud.' },
          { level: 5, text: 'Multi-cloud or cloud-native architecture with automated scaling and cost optimisation.' }
        ]
      },
      {
        id: 'ti3',
        text: 'How well does the bank use APIs for integration and innovation?',
        options: [
          { level: 1, text: 'No API strategy. Systems are integrated through batch files or manual processes.' },
          { level: 2, text: 'Some APIs exist for internal integration but are not standardised or documented.' },
          { level: 3, text: 'API management platform with documented, versioned APIs for key services.' },
          { level: 4, text: 'Open API strategy enabling fintech partnerships and third-party innovation.' },
          { level: 5, text: 'API-first architecture with an open banking ecosystem and developer portal.' }
        ]
      },
      {
        id: 'ti4',
        text: 'How mature are the bank\'s DevOps and deployment practices?',
        options: [
          { level: 1, text: 'Manual deployments with long release cycles (quarterly or less frequent).' },
          { level: 2, text: 'Some automation in build/deploy but releases are still infrequent and risky.' },
          { level: 3, text: 'CI/CD pipelines for key applications with regular release cadence.' },
          { level: 4, text: 'Full DevOps culture with automated testing, deployment, monitoring, and rollback.' },
          { level: 5, text: 'Continuous delivery with feature flags, canary deployments, and infrastructure as code.' }
        ]
      },
      {
        id: 'ti5',
        text: 'How resilient and scalable is the bank\'s technology infrastructure?',
        options: [
          { level: 1, text: 'Frequent outages. Infrastructure struggles under peak load.' },
          { level: 2, text: 'Basic redundancy exists but disaster recovery is untested or incomplete.' },
          { level: 3, text: 'Defined DR strategy with regular testing and adequate capacity planning.' },
          { level: 4, text: 'High availability architecture with auto-scaling, load balancing, and real-time monitoring.' },
          { level: 5, text: 'Self-healing infrastructure with chaos engineering, global redundancy, and near-zero downtime.' }
        ]
      }
    ]
  },
  {
    id: 'innovation',
    name: 'Innovation & Fintech Partnerships',
    icon: '💡',
    questions: [
      {
        id: 'in1',
        text: 'How does the bank approach fintech partnerships?',
        options: [
          { level: 1, text: 'No engagement with fintechs. They are viewed primarily as competitors.' },
          { level: 2, text: 'Informal awareness of fintech landscape but no structured partnership approach.' },
          { level: 3, text: 'Active fintech engagement with some partnerships or vendor relationships.' },
          { level: 4, text: 'Strategic fintech partnership programme with co-creation and integration capabilities.' },
          { level: 5, text: 'Fintech ecosystem orchestrator with accelerator, investment arm, and embedded finance offerings.' }
        ]
      },
      {
        id: 'in2',
        text: 'How does the bank manage its innovation pipeline?',
        options: [
          { level: 1, text: 'No formal innovation process. New ideas rarely move beyond discussion.' },
          { level: 2, text: 'Ad-hoc innovation efforts driven by individual champions.' },
          { level: 3, text: 'Structured innovation process with idea submission, evaluation, and piloting.' },
          { level: 4, text: 'Innovation portfolio management with stage-gate process and dedicated funding.' },
          { level: 5, text: 'Open innovation ecosystem with internal and external idea sourcing, rapid prototyping, and scaling.' }
        ]
      },
      {
        id: 'in3',
        text: 'How quickly can the bank develop and launch new digital products?',
        options: [
          { level: 1, text: 'Product development takes 12+ months. Time-to-market is very slow.' },
          { level: 2, text: '6–12 months for new digital products with significant approval bottlenecks.' },
          { level: 3, text: '3–6 months with structured product development and agile delivery.' },
          { level: 4, text: 'Under 3 months with cross-functional squads and rapid iteration.' },
          { level: 5, text: 'Weeks to launch MVPs with continuous iteration, A/B testing, and data-driven refinement.' }
        ]
      },
      {
        id: 'in4',
        text: 'How well does the bank monitor and adopt emerging technologies?',
        options: [
          { level: 1, text: 'No technology scouting or tracking of emerging trends.' },
          { level: 2, text: 'Ad-hoc awareness through conferences and publications but no formal process.' },
          { level: 3, text: 'Technology radar or scouting function that tracks and evaluates emerging tech.' },
          { level: 4, text: 'Formal emerging tech programme with proof-of-concepts and strategic investment.' },
          { level: 5, text: 'Active participant in shaping industry technology standards with early adoption of proven innovations.' }
        ]
      },
      {
        id: 'in5',
        text: 'How innovative is the bank\'s approach to Islamic finance products?',
        options: [
          { level: 1, text: 'Standard Islamic finance products with no digital differentiation.' },
          { level: 2, text: 'Some digital enhancements to existing products but no fundamentally new offerings.' },
          { level: 3, text: 'Digital-first Islamic finance products designed for modern customer needs.' },
          { level: 4, text: 'Innovative Shariah-compliant fintech solutions blending tradition with technology.' },
          { level: 5, text: 'Global leader in digital Islamic finance innovation with blockchain, tokenisation, and AI-driven products.' }
        ]
      }
    ]
  },
  {
    id: 'regtech',
    name: 'Regulatory Technology & Compliance',
    icon: '📋',
    questions: [
      {
        id: 'rt1',
        text: 'How digitised are regulatory reporting and compliance processes?',
        options: [
          { level: 1, text: 'Regulatory reporting is manual using spreadsheets and document-based submissions.' },
          { level: 2, text: 'Some automated reports but significant manual data gathering and validation.' },
          { level: 3, text: 'Automated regulatory reporting with data feeds from core systems.' },
          { level: 4, text: 'Real-time compliance monitoring with automated alerts and exception management.' },
          { level: 5, text: 'AI-driven regulatory intelligence that predicts changes and auto-adapts compliance processes.' }
        ]
      },
      {
        id: 'rt2',
        text: 'How mature is the bank\'s anti-money laundering (AML) technology?',
        options: [
          { level: 1, text: 'Manual AML processes with basic rule-based screening.' },
          { level: 2, text: 'Automated screening but high false-positive rates and manual case management.' },
          { level: 3, text: 'Modern AML platform with improved detection and case management workflows.' },
          { level: 4, text: 'AI-enhanced AML with machine learning models reducing false positives and improving detection.' },
          { level: 5, text: 'Network analytics and AI-powered AML with cross-institution intelligence sharing.' }
        ]
      },
      {
        id: 'rt3',
        text: 'How well does the bank use technology for Shariah compliance?',
        options: [
          { level: 1, text: 'Shariah compliance is entirely manual with periodic reviews by the board.' },
          { level: 2, text: 'Basic digital records of Shariah rulings but processes are still manual.' },
          { level: 3, text: 'Digital Shariah compliance tracking with automated checks for key transactions.' },
          { level: 4, text: 'Integrated Shariah compliance technology embedded in product development and transactions.' },
          { level: 5, text: 'AI-powered Shariah compliance with real-time monitoring, automated screening, and predictive advisory.' }
        ]
      },
      {
        id: 'rt4',
        text: 'How mature is the bank\'s data privacy and protection capability?',
        options: [
          { level: 1, text: 'Limited awareness of data privacy requirements. No formal data protection programme.' },
          { level: 2, text: 'Basic data protection policies exist but implementation is inconsistent.' },
          { level: 3, text: 'Formal data protection programme with privacy impact assessments and consent management.' },
          { level: 4, text: 'Privacy by design embedded in all digital projects with automated compliance monitoring.' },
          { level: 5, text: 'Advanced privacy engineering with differential privacy, anonymisation, and customer data sovereignty.' }
        ]
      },
      {
        id: 'rt5',
        text: 'How well does the bank manage regulatory change?',
        options: [
          { level: 1, text: 'Reactive approach to regulatory change. Compliance gaps are common.' },
          { level: 2, text: 'Regulatory changes are tracked manually but implementation is often delayed.' },
          { level: 3, text: 'Structured regulatory change management with impact assessments and implementation plans.' },
          { level: 4, text: 'Automated regulatory change tracking with impact analysis and compliance workflow integration.' },
          { level: 5, text: 'Predictive regulatory intelligence with proactive compliance and industry leadership in standards.' }
        ]
      }
    ]
  },
  {
    id: 'digital-products',
    name: 'Digital Products & Services',
    icon: '📱',
    questions: [
      {
        id: 'dp1',
        text: 'How mature is the bank\'s digital payments ecosystem?',
        options: [
          { level: 1, text: 'Basic transfer services only. No real-time payments or digital wallet integration.' },
          { level: 2, text: 'Some digital payment options available but limited to standard channels.' },
          { level: 3, text: 'Comprehensive digital payments including real-time, QR, and mobile payments.' },
          { level: 4, text: 'Advanced payment ecosystem with tokenisation, contactless, and cross-border capabilities.' },
          { level: 5, text: 'Next-generation payments with embedded finance, programmable money, and instant settlement.' }
        ]
      },
      {
        id: 'dp2',
        text: 'How digitised are the bank\'s lending and financing processes?',
        options: [
          { level: 1, text: 'Fully paper-based lending with manual credit assessment and long turnaround.' },
          { level: 2, text: 'Some digital forms but credit decisions and disbursement are still largely manual.' },
          { level: 3, text: 'Digital lending platform with automated credit scoring and electronic documentation.' },
          { level: 4, text: 'End-to-end digital lending with real-time decisions, e-signatures, and instant disbursement.' },
          { level: 5, text: 'AI-driven lending with alternative data scoring, dynamic pricing, and embedded financing.' }
        ]
      },
      {
        id: 'dp3',
        text: 'How well developed are the bank\'s digital savings and investment products?',
        options: [
          { level: 1, text: 'Standard savings accounts with no digital differentiation.' },
          { level: 2, text: 'Basic digital savings features (e.g. goal setting) but limited investment products.' },
          { level: 3, text: 'Digital savings with goal tracking, automated contributions, and basic investment options.' },
          { level: 4, text: 'Comprehensive digital wealth management with robo-advisory and portfolio tracking.' },
          { level: 5, text: 'AI-powered financial planning with personalised investment strategies and Shariah-compliant options.' }
        ]
      },
      {
        id: 'dp4',
        text: 'How mature is the bank\'s approach to open banking and APIs for third parties?',
        options: [
          { level: 1, text: 'No open banking capabilities or external API access.' },
          { level: 2, text: 'Awareness of open banking but no APIs available to third parties.' },
          { level: 3, text: 'Basic open banking APIs available with partner access and security controls.' },
          { level: 4, text: 'Developer portal with comprehensive APIs, sandbox, and active partner ecosystem.' },
          { level: 5, text: 'Open banking leader with embedded finance, Banking-as-a-Service, and ecosystem orchestration.' }
        ]
      },
      {
        id: 'dp5',
        text: 'How well does the bank use digital channels for cross-selling and upselling?',
        options: [
          { level: 1, text: 'No digital cross-selling. Product recommendations are manual and in-branch only.' },
          { level: 2, text: 'Basic product banners on digital channels but not targeted or data-driven.' },
          { level: 3, text: 'Data-driven product recommendations on digital channels based on customer segments.' },
          { level: 4, text: 'Real-time, personalised offers triggered by customer behaviour and life events.' },
          { level: 5, text: 'AI-powered next-best-action engine delivering contextual, Shariah-compliant product recommendations.' }
        ]
      }
    ]
  }
];

export { AREAS };
