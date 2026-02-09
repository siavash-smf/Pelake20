import React, { useState, useEffect } from 'react';
import { generateBlogContent } from './services/geminiService';
import { BlogPost, AppStatus, WordPressConfig } from './types';
import { Button } from './components/Button';
import { ArticlePreview } from './components/ArticlePreview';
import { Icons } from './components/Icon';

const STORAGE_KEY = 'pelake20_wp_config';

export default function App() {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [blogPost, setBlogPost] = useState<BlogPost | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  
  // WordPress Configuration State
  const [showConfig, setShowConfig] = useState(false);
  const [wpConfig, setWpConfig] = useState<WordPressConfig>({
    url: 'https://pelake20.com',
    username: '',
    appPassword: ''
  });

  // Load config on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setWpConfig(JSON.parse(saved));
    }
  }, []);

  // Save config
  const handleSaveConfig = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wpConfig));
    setShowConfig(false);
  };

  // 1. Generation Step
  const handleGenerate = async () => {
    setStatus(AppStatus.GENERATING);
    setErrorMsg(null);
    setBlogPost(null);
    
    try {
      const post = await generateBlogContent();
      setBlogPost(post);
      setStatus(AppStatus.REVIEW);
    } catch (err) {
      setStatus(AppStatus.ERROR);
      setErrorMsg(err instanceof Error ? err.message : "خطایی رخ داد");
    }
  };

  // 2. Update Content during Edit
  const handleUpdatePost = (field: keyof BlogPost, value: string) => {
    if (!blogPost) return;
    setBlogPost({ ...blogPost, [field]: value });
  };

  // 3. Publish Step
  const handlePublish = async () => {
    if (!blogPost) return;
    setStatus(AppStatus.PUBLISHING);
    setErrorMsg(null);

    try {
      // Basic validation
      if (!wpConfig.username || !wpConfig.appPassword) {
        throw new Error("لطفا تنظیمات اتصال به وردپرس (نام کاربری و رمز عبور برنامه) را وارد کنید.");
      }

      // Prepare payload for WP REST API
      const auth = btoa(`${wpConfig.username}:${wpConfig.appPassword}`);
      const endpoint = `${wpConfig.url.replace(/\/$/, '')}/wp-json/wp/v2/posts`;

      const payload = {
        title: blogPost.title,
        content: blogPost.content, // Many WP setups accept HTML, but some plugins handle Markdown. Usually raw HTML is safer, but for this demo we send content.
        status: 'draft', // Safety first: publish as draft
        excerpt: blogPost.excerpt,
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${auth}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        // Handle common CORS or Auth errors
        if (response.status === 401) throw new Error("احراز هویت ناموفق بود. لطفا نام کاربری و رمز عبور برنامه را چک کنید.");
        if (response.status === 403) throw new Error("دسترسی غیرمجاز. لطفا دسترسی‌های کاربر را چک کنید.");
        if (response.status === 0) throw new Error("خطای شبکه (CORS). مرورگر اجازه ارسال مستقیم به این دامین را نداد. لطفا از دکمه کپی استفاده کنید و دستی منتشر کنید.");
        throw new Error(`خطای سرور: ${response.statusText}`);
      }

      setStatus(AppStatus.SUCCESS);
    } catch (err) {
      setStatus(AppStatus.ERROR);
      setErrorMsg(err instanceof Error ? err.message : "خطا در انتشار");
    }
  };

  // Fallback: Copy to clipboard
  const handleCopy = () => {
    if (!blogPost) return;
    const textToCopy = `# ${blogPost.title}\n\n${blogPost.content}`;
    navigator.clipboard.writeText(textToCopy);
    alert("محتوا در حافظه کپی شد!");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary-100 p-2 rounded-lg text-primary-600">
              <Icons.PenTool className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-900">نویسنده هوشمند Pelake20</h1>
              <p className="text-xs text-slate-500">تولید محتوای تخصصی ساختمان</p>
            </div>
          </div>
          
          <button 
            onClick={() => setShowConfig(!showConfig)}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            title="تنظیمات"
          >
            <Icons.Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Configuration Panel (Collapsible) */}
      {showConfig && (
        <div className="bg-slate-50 border-b border-slate-200 p-6 animate-in slide-in-from-top-4">
          <div className="max-w-xl mx-auto space-y-4">
            <h3 className="font-semibold text-slate-800 mb-2 flex items-center gap-2">
              <Icons.Globe className="w-4 h-4" />
              اتصال به وردپرس
            </h3>
            
            <div className="bg-blue-50 text-blue-800 p-4 rounded-lg text-sm space-y-2 mb-4 border border-blue-100">
              <p className="font-bold flex items-center gap-2">
                <Icons.AlertCircle className="w-4 h-4" />
                راهنمای دریافت رمز عبور برنامه:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-blue-700">
                <li>وارد پیشخوان وردپرس خود شوید.</li>
                <li>به منوی <strong>کاربران {'>'} شناسنامه (Profile)</strong> بروید.</li>
                <li>به پایین صفحه اسکرول کنید تا بخش <strong>رمزهای عبور برنامه (Application Passwords)</strong> را ببینید.</li>
                <li>یک نام (مثلاً <code>Pelake20 AI</code>) وارد کرده و دکمه "افزودن" را بزنید.</li>
                <li>رمز عبور تولید شده را کپی کرده و در فیلد زیر قرار دهید.</li>
              </ol>
              <p className="text-xs mt-2 text-blue-600 border-t border-blue-200 pt-2">
                * نکته: اگر با خطای شبکه (CORS) مواجه شدید، باید افزونه‌ای مانند <strong>Basic Auth with Application Passwords</strong> یا <strong>WP CORS</strong> را روی سایت خود نصب کنید تا اجازه درخواست از راه دور صادر شود.
              </p>
            </div>

            <div className="grid gap-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">آدرس سایت</label>
                <input 
                  type="text" 
                  value={wpConfig.url}
                  onChange={e => setWpConfig({...wpConfig, url: e.target.value})}
                  className="w-full border rounded px-3 py-2 text-sm text-left" // ltr for url
                  dir="ltr"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">نام کاربری</label>
                  <input 
                    type="text" 
                    value={wpConfig.username}
                    onChange={e => setWpConfig({...wpConfig, username: e.target.value})}
                    className="w-full border rounded px-3 py-2 text-sm text-left"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">رمز عبور برنامه (App Password)</label>
                  <input 
                    type="password" 
                    value={wpConfig.appPassword}
                    onChange={e => setWpConfig({...wpConfig, appPassword: e.target.value})}
                    className="w-full border rounded px-3 py-2 text-sm text-left"
                    placeholder="xxxx xxxx xxxx xxxx"
                    dir="ltr"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-2">
                <Button variant="outline" size="sm" onClick={() => setShowConfig(false)}>بستن</Button>
                <Button size="sm" onClick={handleSaveConfig}>ذخیره تنظیمات</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8">
        
        {/* State: IDLE */}
        {status === AppStatus.IDLE && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-6">
            <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-100 max-w-lg w-full">
              <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Icons.Dashboard className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">آماده نوشتن مقاله جدید؟</h2>
              <p className="text-slate-600 mb-8">
                موضوع: <span className="font-semibold text-primary-700">ساختمان‌های کم‌مصرف</span>
                <br />
                من اینترنت را برای جدیدترین تکنولوژی‌ها جستجو می‌کنم و یک مقاله ۶۰۰ تا ۷۰۰ کلمه‌ای می‌نویسم.
              </p>
              <Button onClick={handleGenerate} className="w-full py-4 text-lg shadow-lg shadow-primary-200">
                شروع جستجو و نوشتن مقاله
              </Button>
            </div>
          </div>
        )}

        {/* State: GENERATING */}
        {status === AppStatus.GENERATING && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-6">
            <div className="bg-white p-12 rounded-2xl shadow-lg border border-slate-100">
              <Icons.Loader className="w-16 h-16 text-primary-500 animate-spin mx-auto mb-6" />
              <h3 className="text-xl font-bold text-slate-800">در حال تحقیق و نگارش...</h3>
              <p className="text-slate-500 mt-2 max-w-sm mx-auto">
                هوش مصنوعی در حال جستجو در وب برای یافتن جدیدترین مطالب درباره ساختمان‌های کم‌مصرف است. لطفا صبر کنید.
              </p>
            </div>
          </div>
        )}

        {/* State: REVIEW / PUBLISHING / SUCCESS / ERROR */}
        {(status === AppStatus.REVIEW || status === AppStatus.PUBLISHING || status === AppStatus.SUCCESS || status === AppStatus.ERROR) && blogPost && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            
            {/* Sidebar Controls */}
            <aside className="lg:col-span-1 space-y-4 order-last lg:order-first">
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 sticky top-24 space-y-4">
                <h3 className="font-bold text-slate-800 pb-2 border-b border-slate-100">پنل انتشار</h3>
                
                <div className="space-y-3">
                  <Button 
                    onClick={() => setIsEditing(!isEditing)} 
                    variant="outline" 
                    className="w-full justify-start"
                    icon={isEditing ? Icons.CheckCircle : Icons.Edit}
                    disabled={status === AppStatus.PUBLISHING || status === AppStatus.SUCCESS}
                  >
                    {isEditing ? 'پایان ویرایش' : 'ویرایش متن'}
                  </Button>

                  <Button 
                    onClick={handlePublish} 
                    variant="primary" 
                    className="w-full justify-start"
                    isLoading={status === AppStatus.PUBLISHING}
                    disabled={status === AppStatus.SUCCESS}
                    icon={Icons.Send}
                  >
                    {status === AppStatus.SUCCESS ? 'منتشر شد' : 'تایید و انتشار'}
                  </Button>

                  <Button 
                    onClick={handleCopy} 
                    variant="secondary" 
                    className="w-full justify-start"
                    icon={Icons.Copy}
                  >
                    کپی در حافظه
                  </Button>
                </div>

                {status === AppStatus.SUCCESS && (
                  <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm flex items-start gap-2">
                    <Icons.CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <p>مقاله با موفقیت به عنوان پیش‌نویس در سایت ذخیره شد.</p>
                  </div>
                )}

                {status === AppStatus.ERROR && (
                  <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm flex items-start gap-2">
                    <Icons.AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <div className="space-y-1">
                      <p className="font-semibold">خطا در عملیات:</p>
                      <p>{errorMsg}</p>
                      <button onClick={handleGenerate} className="text-red-800 underline mt-2 text-xs">تلاش مجدد برای تولید</button>
                    </div>
                  </div>
                )}
                
                <div className="pt-4 border-t border-slate-100">
                    <button onClick={() => setStatus(AppStatus.IDLE)} className="text-sm text-slate-500 hover:text-slate-800 w-full text-right px-2">
                        ← بازگشت به صفحه اصلی
                    </button>
                </div>
              </div>
            </aside>

            {/* Content Preview/Edit Area */}
            <div className="lg:col-span-3">
              <div className="bg-white p-8 md:p-12 rounded-xl shadow-sm border border-slate-200 min-h-[600px]">
                <ArticlePreview 
                  post={blogPost} 
                  isEditing={isEditing} 
                  onChange={handleUpdatePost} 
                />
              </div>
            </div>
            
          </div>
        )}

      </main>
    </div>
  );
}