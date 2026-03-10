export interface MockBlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  authorName: string;
  category: string;
  tags: string[];
  featured: boolean;
  viewCount: number;
  readTimeMinutes: number;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string;
  createdAt: string;
}

export const MOCK_BLOG_POSTS: MockBlogPost[] = [
  {
    id: "mock-1",
    slug: "spring-essentials-2025",
    title: "2025 春夏必備單品：10 件打造法式日常的關鍵衣著",
    excerpt:
      "春天到來，你的衣櫃準備好了嗎？這份清單幫你用最少單品，完成一週不重複的優雅穿搭。",
    content: `
<h2>為什麼是這 10 件？</h2>
<p>我們從版型、材質、實穿度三個面向挑選，目標是建立一個「好搭、耐看、能重複穿」的衣櫃骨架。</p>
<h3>1. 白襯衫</h3>
<p>選擇略寬鬆版型，單穿俐落、外搭針織也不會卡肩。</p>
<h3>2. 直筒牛仔褲</h3>
<p>高腰直筒最容易修飾比例，搭球鞋或樂福鞋都成立。</p>
<h3>3. 輕薄風衣</h3>
<p>早晚溫差大的季節，風衣是最穩定的外層選擇。</p>
<blockquote>把衣櫃從「很多件」改成「很多組合」，日常會輕鬆非常多。</blockquote>
<p>如果你剛開始整理衣櫃，建議先從中性色開始，再逐步加入重點色配件。</p>
    `,
    coverImageUrl: null,
    authorName: "Maison 編輯部",
    category: "穿搭指南",
    tags: ["春夏", "衣櫃整理", "法式風格"],
    featured: true,
    viewCount: 1280,
    readTimeMinutes: 5,
    metaTitle: "2025 春夏必備單品指南 | MAISON",
    metaDescription: "用 10 件實穿單品打造法式日常風格，適合通勤與週末。",
    publishedAt: "2025-03-08",
    createdAt: "2025-03-08",
  },
  {
    id: "mock-2",
    slug: "summer-sunscreen-guide",
    title: "夏日防曬全攻略：選對 SPF，讓你美麗不留痕",
    excerpt:
      "防曬不是只有豔陽天才需要，從通勤到戶外活動，挑對質地與係數才是關鍵。",
    content: `
<h2>先看生活情境，再選係數</h2>
<p>日常通勤可選 SPF30；長時間戶外建議 SPF50+ 並每 2-3 小時補擦。</p>
<h3>質地怎麼挑？</h3>
<ul>
  <li>油肌：清爽凝膠型</li>
  <li>乾肌：乳霜型或精華乳</li>
  <li>敏感肌：成分簡潔、無香精配方</li>
</ul>
<p>別忘了頸部、耳後與手背，這些位置最常被忽略。</p>
    `,
    coverImageUrl: null,
    authorName: "美妝編輯",
    category: "護膚保養",
    tags: ["防曬", "夏季保養"],
    featured: false,
    viewCount: 890,
    readTimeMinutes: 4,
    metaTitle: "夏日防曬攻略 | MAISON",
    metaDescription: "依場景挑選 SPF 與質地，建立實用防曬習慣。",
    publishedAt: "2025-03-05",
    createdAt: "2025-03-05",
  },
  {
    id: "mock-3",
    slug: "sneaker-styling",
    title: "球鞋穿搭進化論：從街頭到辦公室的百變風格",
    excerpt: "同一雙球鞋，透過外套與下身變化，就能切換休閒、通勤與半正式風格。",
    content: `
<h2>球鞋不是只能休閒</h2>
<p>只要控制色彩與材質，球鞋完全可以出現在辦公室穿搭中。</p>
<h3>三種快速搭配公式</h3>
<ol>
  <li>西裝外套 + 牛仔褲 + 白球鞋</li>
  <li>襯衫洋裝 + 短襪 + 厚底球鞋</li>
  <li>針織上衣 + 寬褲 + 復古跑鞋</li>
</ol>
<p>鞋子顏色建議以白、灰、米色為主，最不容易出錯。</p>
    `,
    coverImageUrl: null,
    authorName: "時尚編輯",
    category: "搭配示範",
    tags: ["球鞋", "通勤穿搭"],
    featured: false,
    viewCount: 650,
    readTimeMinutes: 3,
    metaTitle: "球鞋穿搭進化論 | MAISON",
    metaDescription: "一雙球鞋搭配三種場合，輕鬆穿出風格變化。",
    publishedAt: "2025-02-20",
    createdAt: "2025-02-20",
  },
  {
    id: "mock-4",
    slug: "minimal-wardrobe-21-items",
    title: "21 件極簡衣櫃挑戰：一個月穿搭不重複",
    excerpt: "極簡不是單調，而是用更清楚的搭配邏輯，減少每天出門前的決策疲勞。",
    content: `
<h2>建立膠囊衣櫃的第一步</h2>
<p>先盤點你本來就常穿的 21 件單品，找出色系主軸與重複率最高的版型。</p>
<p>接著用「上衣 7 / 下身 5 / 外套 4 / 鞋 3 / 包 2」比例去組合。</p>
<blockquote>真正好穿的衣櫃，不在於數量，而在於每件都能和其他單品對話。</blockquote>
    `,
    coverImageUrl: null,
    authorName: "風格顧問 Celine",
    category: "穿搭指南",
    tags: ["膠囊衣櫃", "極簡生活"],
    featured: false,
    viewCount: 1520,
    readTimeMinutes: 6,
    metaTitle: "21 件極簡衣櫃挑戰 | MAISON",
    metaDescription: "透過膠囊衣櫃方法，打造高重複穿搭的實用衣櫥。",
    publishedAt: "2025-02-15",
    createdAt: "2025-02-15",
  },
  {
    id: "mock-5",
    slug: "night-skincare-5-steps",
    title: "晚間保養 5 步驟：忙碌上班族也能穩定養膚",
    excerpt: "把保養流程縮短到最有效率的五個步驟，讓肌膚在睡眠期間有效修護。",
    content: `
<h2>簡化，才做得到</h2>
<p>清潔、化妝水、精華、乳霜、防護油封層，五步驟足以完成夜間修護。</p>
<p>若當天有上妝，請務必雙重清潔；若肌膚狀態不穩，先停用高濃度酸類。</p>
    `,
    coverImageUrl: null,
    authorName: "保養研究員 Miao",
    category: "護膚保養",
    tags: ["夜間保養", "修護"],
    featured: false,
    viewCount: 780,
    readTimeMinutes: 4,
    metaTitle: "晚間保養 5 步驟 | MAISON",
    metaDescription: "高效率夜間保養流程，適合忙碌上班族。",
    publishedAt: "2025-02-10",
    createdAt: "2025-02-10",
  },
  {
    id: "mock-6",
    slug: "brand-journal-first-store",
    title: "品牌日誌：第一間門市開幕前，我們做了哪些準備",
    excerpt: "從選址、動線、陳列到香氛，紀錄 MAISON 第一間門市誕生前的幕後故事。",
    content: `
<h2>空間是品牌語言的延伸</h2>
<p>我們花了三個月調整動線，希望顧客一進門就能感受到「慢慢逛」的節奏。</p>
<p>燈光色溫、木作材質、試衣間鏡面角度，每一項都經過反覆測試。</p>
    `,
    coverImageUrl: null,
    authorName: "品牌營運團隊",
    category: "品牌故事",
    tags: ["品牌日誌", "門市"],
    featured: false,
    viewCount: 930,
    readTimeMinutes: 5,
    metaTitle: "品牌日誌：第一間門市開幕 | MAISON",
    metaDescription: "分享 MAISON 第一間門市開幕前的幕後準備。",
    publishedAt: "2025-02-05",
    createdAt: "2025-02-05",
  },
];
