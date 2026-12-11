import { type AudienceProduct, type PageBlock } from '@/app/components/PageBlocks';
// import audienceIndividual from "@/assets/audience-individual.jpg";
// import audienceInvestor from "@/assets/audience-investor.jpg";
// import audienceOverseas from "@/assets/audience-overseas.jpg";
// import audienceBanner from "@/assets/audience-banner.jpg";
// import heroBackground from "https://cog-techs.com/go-tech/2026/02/11/background.webp";
// import coreHero from "https://cog-techs.com/go-tech/2026/02/11/core-hero.jpg";
// import SystemFeaturesHero from "https://cog-techs.com/go-tech/2026/02/11/system-features.webp";

export const defaultHomeBlocks: PageBlock[] = [
  {
    id: 'home-hero',
    type: 'hero',
    variant: 'product-switcher',
    defaultProduct: 'pms',
    overlayGradient: 'linear-gradient(to right, rgba(41, 48, 61, 0.8), rgba(41, 48, 61, 0.5), transparent)',
    products: [
      {
        key: 'pms',
        label: 'PMS 租務系統',
        backgroundImage: '/images/hero-house.jpg',
        backgroundImageAlt: '夕陽下的物業',
        title: '租務數碼，一 Go 到位',
        titleSecondary: 'COG-TECHS租務系統',
        subtitle: '繳費·分配差餉·查帳·維修確認·租期通知',
        detailButtonText: '了解 PMS 系統',
        detailButtonLink: '/system-features?product=pms',
        trialButtonText: '立即開始14天免費試用',
        trialButtonLink: '/free-trial'
      },
      {
        key: 'hr',
        label: 'HR 人力資源系統',
        backgroundImage: '/images/hero-hr.jpg',
        backgroundImageAlt: '現代化辦公室團隊協作',
        title: '越多員工，\n越要高效管理！',
        titleSecondary: 'COG-TECHS HR 人力資源管理系統',
        subtitle: '一站式處理員工資料、入職離職、考勤假期、薪資績效及培訓管理，讓 HR 工作更簡單、更準確、更高效。',
        detailButtonText: '了解 HR 系統',
        detailButtonLink: '/system-features?product=hr',
        trialButtonText: '立即開始14天免費試用',
        trialButtonLink: '/free-trial'
      }
    ],
    title: '越多物業，\n越易管理！',
    titleSecondary: 'COG-TECHS租務系統',
    subtitle: '專注 分間單位、套房、簡樸房 租務系統。',
    titleStyle: {
      fontSize: '3rem',
      color: 'white',
      lineHeight: 1.25
    },
    titleSecondaryStyle: {
      fontSize: '3rem',
      color: 'white'
    },
    subtitleStyle: {
      fontSize: '1.25rem',
      color: 'var(--color-white)'
    },
    sectionStyle: {
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      minHeight: '37.5rem',
      paddingTop: '6.25rem'
    },
    contentStyle: {
      width: '100%'
    },
    backgroundImage: 'https://cog-techs.com/go-tech/2026/02/11/background.webp'
  },
  {
    id: 'home-section',
    type: 'section',
    products: [
      {
        key: 'pms',
        title: 'Techs 租務系統｜一站式物業租務數碼平台',
        intro: '由問盤、租契管理、自動收租、按金紀錄到差餉帳務，一套系統管理全流程。'
      },
      {
        key: 'hr',
        title: '人力資源管理系統，一站式 SaaS 解決方案！',
        intro: '覆蓋人事、考勤、薪資、審批、績效、培訓與報表分析，助企業建立標準化、數碼化的人力資源管理流程。'
      }
    ],
    title: 'Techs 租務系統｜一站式物業租務數碼平台',
    intro: '由問盤、租契管理、自動收租、按金紀錄到差餉帳務，一套系統管理全流程。'
  },
  {
    id: 'home-testimonial',
    type: 'testimonial',
    products: [
      {
        key: 'pms',
        title: '更標準，更高效的管理方式',
        description: '業務流程更規範、更專業，讓租務管理有章可循、執行一致。',
        image: 'https://cog-techs.com/_next/static/media/home-office.2-1ffaor7knpq.jpg',
        items: [
          '資訊集中與同步：所有物業、租約、收租、維修與文件資料統一管理，減少四處翻查與重複輸入。',
          '多終端使用：支援電腦與手機等多裝置操作，隨時查看與跟進。',
          '節省人力成本：以清晰流程與集中管理減少人手投入，提升整體處理效率，讓租務管理更便捷、更高效。'
        ]
      },
      {
        key: 'hr',
        title: '更標準，更高效的管理方式',
        description: '業務流程更規範、更專業，讓租務管理有章可循、執行一致。',
        image: 'https://cog-techs.com/_next/static/media/home-office.2-1ffaor7knpq.jpg',
        items: [
          '資訊集中與同步：所有物業、租約、收租、維修與文件資料統一管理，減少四處翻查與重複輸入。',
          '多終端使用：支援電腦與手機等多裝置操作，隨時查看與跟進。',
          '節省人力成本：以清晰流程與集中管理減少人手投入，提升整體處理效率，讓租務管理更便捷、更高效。'
        ]
      }
    ]
  }
];

export const defaultSystemFeaturesBlocks: PageBlock[] = [
  {
    id: 'hero',
    type: 'hero',
    variant: 'product-switcher',
    defaultProduct: 'pms',
    overlayGradient: 'linear-gradient(to right, rgba(26, 32, 44, 0.82), rgba(26, 32, 44, 0.48), transparent)',
    products: [
      {
        key: 'pms',
        label: 'PMS 租務系統',
        backgroundImage: 'https://cog-techs.com/go-tech/2026/02/11/system-features.webp',
        backgroundImageAlt: 'COG-PMS 系統功能',
        title: 'COG-PMS功能',
        titleSecondary: '',
        subtitle: '探索COG-PMS 的一系列功能，旨在簡化您的租務需求。',
        detailButtonText: '',
        detailButtonLink: '',
        trialButtonText: '立即開始14天免費試用',
        trialButtonLink: '/account/register'
      },
      {
        key: 'hr',
        label: 'HR 人力資源系統',
        backgroundImage: '/images/hero-hr.jpg',
        backgroundImageAlt: 'COG-HR 系統功能',
        title: 'COG-HR功能',
        titleSecondary: '',
        subtitle: '覆蓋人事、考勤、薪資、審批、績效、培訓與報表分析，助企業建立標準化、數碼化的人力資源管理流程。',
        detailButtonText: '',
        detailButtonLink: '',
        trialButtonText: '立即開始14天免費試用',
        trialButtonLink: '/account/register'
      }
    ],
    title: 'COG-PMS功能',
    titleSecondary: '',
    subtitle: '探索COG-PMS 的一系列功能，旨在簡化您的租務需求。',
    subtitleStyle: {
      fontSize: '1.125rem',
      color: 'var(--color-background)',
      marginBottom: '2rem'
    },
    buttonText: '立即開始14天免費試用',
    buttonLink: '/account/register',
    backgroundImage: 'https://cog-techs.com/go-tech/2026/02/11/system-features.webp',
    sectionStyle: {
      display: 'flex',
      alignItems: 'center',
      minHeight: '37.5rem'
    },
    buttonStyle: {}
  },
  {
    id: 'features',
    type: 'featureGrid',
    title: '所有功能',
    subtitle: '更全面更完善的功能，能夠更快捷方便管理你的物業。',
    items: [
      { icon: 'Users', label: '人事管理' },
      { icon: 'Building2', label: '場地管理' },
      { icon: 'FileText', label: '租約管理' },
      { icon: 'DollarSign', label: '價格管理' },
      { icon: 'UserCog', label: '代理管理' },
      { icon: 'LayoutGrid', label: '單位管理' },
      { icon: 'Store', label: '營鋪模組' },
      { icon: 'Wallet', label: '租金管理' },
      { icon: 'Calculator', label: '會計功能' },
      { icon: 'Receipt', label: '收租發票' },
      { icon: 'RefreshCw', label: '快速續約功能' },
      { icon: 'PenTool', label: '線上簽約功能' }
    ]
  }
];

export const defaultCoreAdvantages: PageBlock[] = [
  {
    id: 'core-advantages-hero',
    type: 'hero',
    variant: 'product-switcher',
    defaultProduct: 'pms',
    overlayGradient: 'linear-gradient(to right, rgba(20, 26, 38, 0.78), rgba(20, 26, 38, 0.38), transparent)',
    products: [
      {
        key: 'pms',
        label: 'PMS 租務系統',
        backgroundImage: 'https://cog-techs.com/go-tech/2026/02/11/core-hero.jpg',
        backgroundImageAlt: 'COG-PMS 核心優勢',
        title: 'COG - PMS',
        titleSecondary: '',
        subtitle: '',
        detailButtonText: '',
        detailButtonLink: '',
        trialButtonText: '',
        trialButtonLink: ''
      },
      {
        key: 'hr',
        label: 'HR 人力資源系統',
        backgroundImage: '/images/hero-hr.jpg',
        backgroundImageAlt: 'COG-HR 核心優勢',
        title: 'COG - HR',
        titleSecondary: '',
        subtitle: '',
        detailButtonText: '',
        detailButtonLink: '',
        trialButtonText: '',
        trialButtonLink: ''
      }
    ],
    title: 'GO - PMS',
    titleStyle: {
      fontSize: '3rem',
      fontWeight: 700,
      color: 'white',
      letterSpacing: '0.05em'
    },
    titleSecondary: '',
    subtitle: '',
    contentStyle: {
      width: '100%',
      height: '100%'
    },
    sectionStyle: {
      display: 'flex',
      alignItems: 'center',
      minHeight: '37.5rem'
    },
    backgroundImage: 'https://cog-techs.com/go-tech/2026/02/11/core-hero.jpg'
  }
];

export const defaultTargetAudience: PageBlock[] = [
  {
    id: 'target-audience-hero',
    type: 'hero',
    variant: 'product-switcher',
    productSwitcherPlacement: 'below-hero',
    defaultProduct: 'pms',
    overlayGradient: 'linear-gradient(to right, rgba(35, 39, 48, 0.76), rgba(35, 39, 48, 0.45), transparent)',
    products: [
      {
        key: 'pms',
        label: 'COG-PMS 物業系統',
        backgroundImage: 'https://cog-techs.com/go-tech/2026/02/11/audience-banner.jpg',
        backgroundImageAlt: 'COG-PMS 適合人群',
        title: '適合人群',
        titleSecondary: '',
        subtitle: 'Target audience',
        detailButtonText: '',
        detailButtonLink: '',
        trialButtonText: '',
        trialButtonLink: ''
      },
      {
        key: 'hr',
        label: 'COG-HR 人力資源',
        backgroundImage: '/images/hero-hr.jpg',
        backgroundImageAlt: 'COG-HR 適合人群',
        title: '適合人群',
        titleSecondary: '',
        subtitle: 'Target audience',
        detailButtonText: '',
        detailButtonLink: '',
        trialButtonText: '',
        trialButtonLink: ''
      }
    ],
    title: '適合人群',
    titleSecondary: '',
    titleStyle: {
      fontSize: '3rem',
      fontWeight: 700,
      color: 'white',
      letterSpacing: '0.05em',
      textAlign: 'center'
    },
    subtitle: 'Target audience',
    subtitleStyle: {
      fontSize: '1.5rem',
      fontWeight: 400,
      color: 'white',
      letterSpacing: '0.05em',
      textAlign: 'center'
    },
    contentStyle: {
      width: '100%',
      height: '100%'
    },
    sectionStyle: {
      display: 'flex',
      alignItems: 'center',
      minHeight: '37.5rem'
    },
    backgroundImage: 'https://cog-techs.com/go-tech/2026/02/11/audience-banner.jpg'
  }
];

export const audienceProducts: AudienceProduct[] = [
  {
    key: 'pms',
    audiences: [
      {
        title: '持有1至3個物業的個人業主',
        description: '管理一次兩到三個, 並打通程序實現同步, 簡化管理, 讓一切井然有序。',
        image: '/images/audience-individual.jpg',
        sort: 9
      },
      {
        title: '持有多只物業或結合物業投資業主',
        description: '投資一兩棟物業? 所有物業資料在雲端集中處理, 讓投資更輕鬆。',
        image: '/images/audience-investor.jpg',
        sort: 8
      },
      {
        title: '長期租賃不在本地的海外業主',
        description: '遙距管理物業? 隨時隨地透過系統查看物業狀況, 讓管理無距離。',
        image: '/images/audience-overseas.jpg',
        sort: 7
      }
    ]
  },
  {
    key: 'hr',
    audiences: [
      {
        title: '中小企業',
        description: '沒有專職 HR 團隊？由入職、考勤到出糧一站完成，一人也能管好全公司人事。',
        image: '/images/hero-hr.jpg',
        sort: 9
      },
      {
        title: '連鎖店及服務業',
        description: '多分店、多更表？支援排班輪更、外勤打卡與跨店調配，考勤薪資自動核算。',
        image: '/images/home-office.jpg',
        sort: 8
      },
      {
        title: '多部門企業',
        description: '架構複雜、審批層級多？部門權限分明，假期審批與績效考核流程標準化。',
        image: '/images/core-office.jpg',
        sort: 7
      }
    ]
  }
];

export const audiences = audienceProducts[0].audiences;
