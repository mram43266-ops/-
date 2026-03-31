import React, { useState, useEffect, useRef } from "react";
import { 
  Link as LinkIcon, 
  Image as ImageIcon, 
  Plus, 
  Trash2, 
  Copy, 
  ExternalLink, 
  History, 
  Settings, 
  ShieldCheck, 
  Camera, 
  MapPin, 
  Mic,
  Share2,
  CheckCircle2,
  AlertCircle,
  Scissors
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { nanoid } from "nanoid";

// Types
interface MergedLink {
  id: string;
  originalUrl: string;
  imageUrl: string;
  title: string;
  description: string;
  shortUrl: string;
  createdAt: string;
}

export default function App() {
  const [links, setLinks] = useState<MergedLink[]>([]);
  const [originalUrl, setOriginalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"create" | "history" | "settings">("create");
  const [copySuccess, setCopySuccess] = useState<string | null>(null);
  const [permissions, setPermissions] = useState({
    camera: false,
    location: false,
    microphone: false
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load links from localStorage on mount
  useEffect(() => {
    const savedLinks = localStorage.getItem("merged_links");
    if (savedLinks) {
      try {
        setLinks(JSON.parse(savedLinks));
      } catch (e) {
        console.error("Failed to parse saved links", e);
      }
    }
  }, []);

  // Save links to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("merged_links", JSON.stringify(links));
  }, [links]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalUrl || !imagePreview) return;

    setIsSubmitting(true);
    const id = nanoid(8);
    const shortUrl = `${window.location.origin}/l/${id}`;

    const newLink: MergedLink = {
      id,
      originalUrl,
      imageUrl: imagePreview,
      title: title || "رابط مدمج",
      description: description || "اضغط لمشاهدة الرابط",
      shortUrl,
      createdAt: new Date().toISOString()
    };

    try {
      // Save to server for the redirect route
      const response = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          originalUrl,
          imageUrl: imagePreview,
          title: title || "رابط مدمج",
          description: description || "اضغط لمشاهدة الرابط"
        })
      });

      if (response.ok) {
        setLinks([newLink, ...links]);
        // Reset form
        setOriginalUrl("");
        setTitle("");
        setDescription("");
        setImageFile(null);
        setImagePreview(null);
        setActiveTab("history");
      } else {
        alert("فشل في حفظ الرابط على الخادم");
      }
    } catch (error) {
      console.error("Error creating link:", error);
      alert("حدث خطأ أثناء إنشاء الرابط");
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteLink = (id: string) => {
    setLinks(links.filter(l => l.id !== id));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(id);
    setTimeout(() => setCopySuccess(null), 2000);
  };

  const requestPermission = async (type: "camera" | "location" | "microphone") => {
    try {
      if (type === "camera") {
        await navigator.mediaDevices.getUserMedia({ video: true });
        setPermissions(prev => ({ ...prev, camera: true }));
      } else if (type === "location") {
        navigator.geolocation.getCurrentPosition(() => {
          setPermissions(prev => ({ ...prev, location: true }));
        });
      } else if (type === "microphone") {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        setPermissions(prev => ({ ...prev, microphone: true }));
      }
    } catch (err) {
      console.error(`Permission denied for ${type}`, err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans pb-24 relative overflow-x-hidden" dir="rtl">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -right-[10%] w-[40%] h-[40%] bg-indigo-600/20 blur-[120px] rounded-full" />
        <div className="absolute top-[20%] -left-[10%] w-[30%] h-[30%] bg-violet-600/20 blur-[100px] rounded-full" />
        <div className="absolute bottom-[10%] right-[20%] w-[25%] h-[25%] bg-blue-600/10 blur-[80px] rounded-full" />
      </div>

      {/* Header */}
      <header className="bg-slate-900/50 backdrop-blur-md border-b border-slate-800 sticky top-0 z-20 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-indigo-600 to-violet-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/20">
            <Share2 className="text-white size-5" />
          </div>
          <h1 className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">رابط الصورة</h1>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setActiveTab("settings")}
            className={`p-2.5 rounded-xl transition-all duration-300 ${activeTab === "settings" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/40" : "text-slate-400 hover:bg-slate-800"}`}
          >
            <Settings className="size-5" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 relative z-10">
        <AnimatePresence mode="wait">
          {activeTab === "create" && (
            <motion.div
              key="create"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              <div className="bg-slate-900/40 backdrop-blur-xl p-6 rounded-3xl shadow-2xl border border-slate-800/50 space-y-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-indigo-500/10 p-2 rounded-lg">
                    <Plus className="text-indigo-400 size-5" />
                  </div>
                  <h2 className="text-xl font-bold">إنشاء رابط مميز</h2>
                </div>

                <form onSubmit={handleCreateLink} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2 px-1">
                      <LinkIcon className="size-3.5" /> الرابط الأصلي
                    </label>
                    <input 
                      type="url" 
                      required
                      placeholder="https://example.com"
                      value={originalUrl}
                      onChange={(e) => setOriginalUrl(e.target.value)}
                      className="w-full px-4 py-4 rounded-2xl bg-slate-950/50 border border-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-white placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2 px-1">
                      <ImageIcon className="size-3.5" /> الصورة المدمجة
                    </label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-indigo-500/50 hover:bg-slate-800/30 transition-all bg-slate-950/30 group"
                    >
                      {imagePreview ? (
                        <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-2xl">
                          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-indigo-900/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                            <span className="text-white text-sm font-bold bg-indigo-600 px-4 py-2 rounded-full shadow-lg">تغيير الصورة</span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="bg-slate-800 p-4 rounded-2xl shadow-inner group-hover:scale-110 transition-transform">
                            <Plus className="text-slate-500 size-6" />
                          </div>
                          <div className="text-center">
                            <span className="text-sm font-bold text-slate-300 block">اضغط لرفع صورة</span>
                            <span className="text-[10px] text-slate-500 mt-1 block">PNG, JPG, WebP</span>
                          </div>
                        </>
                      )}
                    </div>
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleImageChange}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">العنوان</label>
                      <input 
                        type="text" 
                        placeholder="عنوان الرابط عند المشاركة"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-4 py-3.5 rounded-2xl bg-slate-950/50 border border-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-white placeholder:text-slate-600"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">الوصف</label>
                      <textarea 
                        placeholder="وصف قصير يظهر تحت العنوان"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-4 py-3.5 rounded-2xl bg-slate-950/50 border border-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none h-24 text-white placeholder:text-slate-600"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    disabled={isSubmitting || !originalUrl || !imagePreview}
                    className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:from-slate-800 disabled:to-slate-800 text-white font-black py-4.5 rounded-2xl shadow-xl shadow-indigo-500/20 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                  >
                    {isSubmitting ? (
                      <div className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Scissors className="size-5" />
                        دمج واختصار الرابط
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Quick Info */}
              <div className="bg-indigo-500/10 p-5 rounded-3xl border border-indigo-500/20 flex gap-4">
                <div className="bg-indigo-500/20 p-2 rounded-xl h-fit">
                  <AlertCircle className="text-indigo-400 size-5 shrink-0" />
                </div>
                <p className="text-sm text-indigo-200/80 leading-relaxed font-medium">
                  عند مشاركة الرابط المختصر، ستظهر الصورة والعنوان اللذين اخترتهما كمعاينة احترافية في تطبيقات التواصل.
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === "history" && (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold flex items-center gap-3">
                  <History className="text-indigo-400 size-6" /> السجل المحفوظ
                </h2>
                <span className="text-[10px] font-black text-indigo-400 bg-indigo-500/10 px-3 py-1.5 rounded-full border border-indigo-500/20 uppercase tracking-widest">{links.length} رابط</span>
              </div>

              {links.length === 0 ? (
                <div className="bg-slate-900/40 backdrop-blur-xl p-16 rounded-3xl border border-slate-800/50 text-center space-y-4 shadow-2xl">
                  <div className="bg-slate-800/50 size-20 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
                    <LinkIcon className="text-slate-600 size-10" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-300 font-bold">لا توجد روابط محفوظة</p>
                    <p className="text-slate-500 text-sm">ابدأ بإنشاء أول رابط مدمج الآن</p>
                  </div>
                  <button 
                    onClick={() => setActiveTab("create")}
                    className="text-indigo-400 font-black text-sm hover:text-indigo-300 transition-colors pt-2"
                  >
                    + إنشاء رابط جديد
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {links.map((link) => (
                    <motion.div 
                      layout
                      key={link.id}
                      className="bg-slate-900/40 backdrop-blur-xl rounded-3xl border border-slate-800/50 overflow-hidden shadow-2xl group"
                    >
                      <div className="aspect-video w-full relative">
                        <img src={link.imageUrl} alt={link.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-60" />
                        <div className="absolute top-3 left-3 flex gap-2">
                          <button 
                            onClick={() => deleteLink(link.id)}
                            className="bg-red-500/20 backdrop-blur-md p-2.5 rounded-xl text-red-400 hover:bg-red-500 hover:text-white transition-all shadow-lg border border-red-500/20"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                      <div className="p-5 space-y-4">
                        <div>
                          <h3 className="font-bold text-white text-lg line-clamp-1">{link.title}</h3>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-1 font-mono">{link.originalUrl}</p>
                        </div>
                        
                        <div className="bg-slate-950/50 p-4 rounded-2xl flex items-center justify-between gap-3 border border-slate-800 group-hover:border-indigo-500/30 transition-colors">
                          <span className="text-sm font-mono text-indigo-400 truncate font-bold">{link.shortUrl}</span>
                          <button 
                            onClick={() => copyToClipboard(link.shortUrl, link.id)}
                            className="shrink-0 p-2.5 hover:bg-slate-800 rounded-xl transition-all text-slate-400 hover:text-white"
                          >
                            {copySuccess === link.id ? <CheckCircle2 className="size-5 text-green-400" /> : <Copy className="size-5" />}
                          </button>
                        </div>

                        <div className="flex gap-3">
                          <a 
                            href={link.shortUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-3 rounded-xl text-sm font-black flex items-center justify-center gap-2 transition-all border border-slate-700"
                          >
                            <ExternalLink className="size-4" /> معاينة
                          </a>
                          <button 
                            onClick={() => copyToClipboard(link.shortUrl, link.id)}
                            className="flex-1 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white py-3 rounded-xl text-sm font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/20"
                          >
                            <Share2 className="size-4" /> مشاركة
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="bg-slate-900/40 backdrop-blur-xl p-6 rounded-3xl shadow-2xl border border-slate-800/50 space-y-8">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-indigo-500/10 p-2 rounded-lg">
                    <ShieldCheck className="text-indigo-400 size-6" />
                  </div>
                  <h2 className="text-xl font-bold">الإعدادات والخصوصية</h2>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-5 bg-slate-950/50 rounded-2xl border border-slate-800 hover:border-indigo-500/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${permissions.camera ? "bg-green-500/10 text-green-400" : "bg-slate-800 text-slate-500"}`}>
                        <Camera className="size-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">الكاميرا</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">لالتقاط صور مباشرة للدمج</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => requestPermission("camera")}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${permissions.camera ? "bg-green-500/20 text-green-400 border border-green-500/20" : "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"}`}
                    >
                      {permissions.camera ? "مفعل" : "تفعيل"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-5 bg-slate-950/50 rounded-2xl border border-slate-800 hover:border-indigo-500/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${permissions.location ? "bg-green-500/10 text-green-400" : "bg-slate-800 text-slate-500"}`}>
                        <MapPin className="size-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">الموقع الجغرافي</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">لإضافة بيانات الموقع للروابط</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => requestPermission("location")}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${permissions.location ? "bg-green-500/20 text-green-400 border border-green-500/20" : "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"}`}
                    >
                      {permissions.location ? "مفعل" : "تفعيل"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-5 bg-slate-950/50 rounded-2xl border border-slate-800 hover:border-indigo-500/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${permissions.microphone ? "bg-green-500/10 text-green-400" : "bg-slate-800 text-slate-500"}`}>
                        <Mic className="size-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">الميكروفون</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">لتسجيل ملاحظات صوتية</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => requestPermission("microphone")}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${permissions.microphone ? "bg-green-500/20 text-green-400 border border-green-500/20" : "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"}`}
                    >
                      {permissions.microphone ? "مفعل" : "تفعيل"}
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-800">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="bg-slate-800 p-2 rounded-lg">
                      <History className="text-slate-400 size-4" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-300">الذاكرة والتخزين</h3>
                  </div>
                  <button 
                    onClick={() => {
                      if (confirm("هل أنت متأكد من مسح جميع الروابط؟")) {
                        setLinks([]);
                        localStorage.removeItem("merged_links");
                      }
                    }}
                    className="w-full py-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl text-sm font-black hover:bg-red-500 hover:text-white transition-all active:scale-[0.98]"
                  >
                    مسح جميع البيانات المحفوظة
                  </button>
                </div>
              </div>

              <div className="text-center text-slate-600 text-[10px] font-bold uppercase tracking-[0.2em] space-y-1">
                <p>رابط الصورة • النسخة الاحترافية</p>
                <p>© 2026 جميع الحقوق محفوظة</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/80 backdrop-blur-xl border-t border-slate-800 px-8 py-4 flex justify-around items-center z-30 shadow-[0_-10px_40px_rgba(0,0,0,0.4)]">
        <button 
          onClick={() => setActiveTab("create")}
          className={`flex flex-col items-center gap-1.5 transition-all duration-300 relative ${activeTab === "create" ? "text-indigo-400 scale-110" : "text-slate-500 hover:text-slate-300"}`}
        >
          <Plus className="size-6" />
          <span className="text-[10px] font-black uppercase tracking-wider">إنشاء</span>
          {activeTab === "create" && <motion.div layoutId="nav-indicator" className="absolute -bottom-1 w-1 h-1 bg-indigo-400 rounded-full" />}
        </button>
        <button 
          onClick={() => setActiveTab("history")}
          className={`flex flex-col items-center gap-1.5 transition-all duration-300 relative ${activeTab === "history" ? "text-indigo-400 scale-110" : "text-slate-500 hover:text-slate-300"}`}
        >
          <History className="size-6" />
          <span className="text-[10px] font-black uppercase tracking-wider">السجل</span>
          {activeTab === "history" && <motion.div layoutId="nav-indicator" className="absolute -bottom-1 w-1 h-1 bg-indigo-400 rounded-full" />}
        </button>
        <button 
          onClick={() => setActiveTab("settings")}
          className={`flex flex-col items-center gap-1.5 transition-all duration-300 relative ${activeTab === "settings" ? "text-indigo-400 scale-110" : "text-slate-500 hover:text-slate-300"}`}
        >
          <Settings className="size-6" />
          <span className="text-[10px] font-black uppercase tracking-wider">الإعدادات</span>
          {activeTab === "settings" && <motion.div layoutId="nav-indicator" className="absolute -bottom-1 w-1 h-1 bg-indigo-400 rounded-full" />}
        </button>
      </nav>
    </div>
  );
}
