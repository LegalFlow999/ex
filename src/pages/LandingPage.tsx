
import React, { useState, useEffect } from 'react';
import { createLead, getFormConfig, incrementFormView } from '../services/api';
import { ArrowRight, CheckCircle, ShieldCheck, Loader2, Check, X, FileText, PenTool } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { FormConfig } from '../types';

const LandingPage: React.FC<{ mockConfig?: FormConfig }> = ({ mockConfig }) => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const formId = searchParams.get('formId');
  
  const [config, setConfig] = useState<FormConfig | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Dynamic Form Data: key is field.mapping, value is input
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState({ title: '', text: '' });
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    const loadConfig = async () => {
      setLoading(true);
      try {
        if (mockConfig) {
          setConfig(mockConfig);
          if (mockConfig.design?.consents) {
            const initialConsents: Record<string, boolean> = {};
            (['terms', 'privacy', 'marketing', 'thirdParty'] as const).forEach(key => {
                if(mockConfig.design?.consents?.[key]?.active) {
                    initialConsents[key] = false;
                }
            });
            setConsents(initialConsents);
          }
          setLoading(false);
          return;
        }

        const targetId = formId || 'default-form';
        let data = await getFormConfig(targetId);
        
        if (!data && targetId !== 'default-form') {
            data = await getFormConfig('default-form');
        }
        
        setConfig(data);
        
        if (data && data.design?.consents) {
            const initialConsents: Record<string, boolean> = {};
            (['terms', 'privacy', 'marketing', 'thirdParty'] as const).forEach(key => {
                if(data.design?.consents?.[key]?.active) {
                    initialConsents[key] = false;
                }
            });
            setConsents(initialConsents);
        }
        
        if (data && !mockConfig) {
            await incrementFormView(data.id);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadConfig();
  }, [formId, mockConfig]);

  useEffect(() => {
    if (config?.design?.pixels && !mockConfig) { // Do not run pixels in preview
      const pixels = config.design.pixels;
      if (pixels.google && !document.getElementById('ga-script')) {
        const script1 = document.createElement('script');
        script1.id = 'ga-script';
        script1.async = true;
        script1.src = `https://www.googletagmanager.com/gtag/js?id=${pixels.google}`;
        document.head.appendChild(script1);

        const script2 = document.createElement('script');
        script2.id = 'ga-config-script';
        script2.innerHTML = `
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${pixels.google}');
        `;
        document.head.appendChild(script2);
      }
      if (pixels.facebook && !document.getElementById('fb-pixel-script')) {
         const script = document.createElement('script');
         script.id = 'fb-pixel-script';
         script.innerHTML = `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${pixels.facebook}');
            fbq('track', 'PageView');
         `;
         document.head.appendChild(script);
      }
    }
  }, [config, mockConfig]);


  const handleChange = (mapping: string, value: any, type: string) => {
    if (type === 'checkbox') {
        const currentVal = formData[mapping] || [];
        const newVal = currentVal.includes(value)
            ? currentVal.filter((v: string) => v !== value)
            : [...currentVal, value];
        setFormData(prev => ({ ...prev, [mapping]: newVal }));
    } else {
        setFormData(prev => ({ ...prev, [mapping]: value }));
    }
  };

  const handleConsentChange = (key: string, checked: boolean) => {
      setConsents(prev => ({ ...prev, [key]: checked }));
  };

  const openConsentModal = (title: string, text: string) => {
      setModalContent({ title, text });
      setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (config) {
      for (const field of config.fields) {
        if (field.required && !formData[field.mapping]) {
          alert(`${field.label} 항목을 입력해주세요.`);
          return;
        }
      }
      if (config.design?.consents) {
          const keys = ['terms', 'privacy', 'marketing', 'thirdParty'] as const;
          for (const key of keys) {
              const item = config.design.consents[key];
              if (item?.active && item.required && !consents[key]) {
                  alert(`${item.label}에 동의해야 신청할 수 있습니다.`);
                  return;
              }
          }
      }
    }
    setSubmitting(true);
    try {
      await createLead({
        source: 'landing_page',
        clientName: formData.clientName || '익명',
        phone: formData.phone || '',
        estimatedDebt: Number((formData.estimatedDebt || '0').replace(/,/g, '')),
        estimatedIncome: Number((formData.estimatedIncome || '0').replace(/,/g, '')),
        region: formData.region || '온라인접수',
        notes: JSON.stringify(formData),
        formId: config?.id
      });
      setSubmitted(true);
    } catch (e) {
      alert("접수 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-500"><Loader2 className="animate-spin" /></div>;
  }

  if (!config) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-500">설문 폼을 찾을 수 없습니다.</div>;
  }

  const themeColor = config.design?.themeColor || '#2563eb';
  const inputStyle = config.design?.formInputStyle || 'box';
  const labelStyle = config.design?.formLabelStyle || 'top';
  const borderRadius = config.design?.formBorderRadius || 'md';
  const btnText = config.design?.submitButtonText || '무료 진단 결과 보기';
  const btnColor = config.design?.submitButtonColor || themeColor;
  const btnTextColor = config.design?.submitButtonTextColor || '#ffffff';

  const borderRadiusClass = { 'none': 'rounded-none', 'sm': 'rounded-sm', 'md': 'rounded-md', 'lg': 'rounded-lg', 'full': 'rounded-full' }[borderRadius];

  const getInputClasses = (type: string) => {
      const base = `w-full transition-all outline-none focus:ring-0 ${borderRadiusClass}`;
      const padding = labelStyle === 'inside' ? 'pt-6 pb-2 px-3' : 'p-3';
      
      let styleClass = '';
      if (inputStyle === 'box') styleClass = 'bg-white border border-gray-300 focus:border-blue-500';
      if (inputStyle === 'underline') styleClass = 'bg-transparent border-b border-gray-300 focus:border-blue-500 rounded-none px-0';
      if (inputStyle === 'filled') styleClass = 'bg-gray-100 border-transparent focus:bg-white focus:ring-2 focus:ring-blue-500';

      return `${base} ${padding} ${styleClass}`;
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-slate-800 p-8 rounded-2xl shadow-2xl text-center border border-slate-700">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}>
            <CheckCircle className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">진단 신청이 완료되었습니다</h2>
          <p className="text-slate-400 mb-8">
            전문 상담원이 검토 후<br/>
            빠른 시일 내에 연락드리겠습니다.
          </p>
          <button onClick={() => { setSubmitted(false); setFormData({}); }} className="text-slate-500 hover:text-slate-300 text-sm underline">
            다시 입력하기
          </button>
        </div>
      </div>
    );
  }

  const fontSizeMap: Record<string, string> = { 'base': 'text-base', 'lg': 'text-lg', 'xl': 'text-xl', '2xl': 'text-2xl', '3xl': 'text-3xl', '4xl': 'text-4xl', '5xl': 'text-5xl', '6xl': 'text-6xl' };
  const fontWeightMap: Record<string, string> = { '400': 'font-normal', '700': 'font-bold', '800': 'font-extrabold', '900': 'font-black' };
  const textAlignMap: Record<string, string> = { 'left': 'text-left', 'center': 'text-center', 'right': 'text-right' };

  const titleStyle = { color: config.design?.heroTitleStyle?.color };
  const subtitleStyle = { color: config.design?.heroSubtitleStyle?.color };
  const titleClasses = `
    ${fontSizeMap[config.design?.heroTitleStyle?.fontSize || '6xl']}
    ${fontWeightMap[config.design?.heroTitleStyle?.fontWeight || '800']}
    ${textAlignMap[config.design?.heroTitleStyle?.textAlign || 'left']}
    text-white leading-tight mb-6
  `;
  const subtitleClasses = `
    ${fontSizeMap[config.design?.heroSubtitleStyle?.fontSize || 'lg']}
    ${textAlignMap[config.design?.heroSubtitleStyle?.textAlign || 'left']}
    text-slate-300 mb-8 leading-relaxed whitespace-pre-wrap max-w-3xl
  `;
  
  const FormComponent = (
     <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap -mx-2">
            {config.fields.map((field) => (
            <div key={field.id} className={`px-2 mb-4 ${field.width === 'half' ? 'w-full sm:w-1/2' : 'w-full'}`}>
                <div className="relative group">
                    {/* Label Logic */}
                    {labelStyle === 'top' && (
                        <label className="block text-sm font-bold text-slate-600 mb-1">
                            {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>
                    )}
                    
                    {['text', 'number', 'tel', 'email'].includes(field.type) && (
                        <div className="relative">
                            <input 
                                type={field.type === 'tel' ? 'tel' : field.type === 'email' ? 'email' : 'text'}
                                required={field.required}
                                className={`${getInputClasses(field.type)} peer placeholder-transparent`}
                                style={{ borderColor: inputStyle === 'box' || inputStyle === 'underline' ? '#e2e8f0' : 'transparent' }}
                                placeholder={field.placeholder || field.label}
                                value={formData[field.mapping] || ''}
                                onChange={e => handleChange(field.mapping, e.target.value, field.type)}
                            />
                            {labelStyle === 'inside' && (
                                <label className={`absolute left-3 transition-all duration-200 pointer-events-none
                                    text-gray-500 peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base 
                                    peer-focus:top-1 peer-focus:text-xs peer-focus:text-blue-500
                                    ${formData[field.mapping] ? 'top-1 text-xs' : ''}
                                `}>
                                    {field.label} {field.required && <span className="text-red-500">*</span>}
                                </label>
                            )}
                        </div>
                    )}
                    
                    {field.type === 'textarea' && ( 
                        <div className="relative">
                            <textarea 
                                required={field.required} 
                                className={`${getInputClasses(field.type)} h-24 peer placeholder-transparent`}
                                style={{ borderColor: inputStyle === 'box' || inputStyle === 'underline' ? '#e2e8f0' : 'transparent' }}
                                placeholder={field.placeholder || field.label} 
                                value={formData[field.mapping] || ''} 
                                onChange={e => handleChange(field.mapping, e.target.value, field.type)} 
                            />
                             {labelStyle === 'inside' && (
                                <label className={`absolute left-3 transition-all duration-200 pointer-events-none
                                    text-gray-500 peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base 
                                    peer-focus:top-1 peer-focus:text-xs peer-focus:text-blue-500
                                    ${formData[field.mapping] ? 'top-1 text-xs' : ''}
                                `}>
                                    {field.label} {field.required && <span className="text-red-500">*</span>}
                                </label>
                            )}
                        </div>
                    )}

                    {field.type === 'select' && ( 
                        <div className="relative">
                             <select 
                                className={`${getInputClasses(field.type)} appearance-none`}
                                style={{ borderColor: inputStyle === 'box' || inputStyle === 'underline' ? '#e2e8f0' : 'transparent' }}
                                value={formData[field.mapping] || ''} 
                                onChange={e => handleChange(field.mapping, e.target.value, field.type)} 
                                required={field.required}
                            > 
                                <option value="" disabled hidden></option> 
                                {field.options?.map(opt => ( <option key={opt} value={opt}>{opt}</option> ))} 
                            </select> 
                            {labelStyle === 'inside' && (
                                <label className={`absolute left-3 transition-all duration-200 pointer-events-none
                                    text-gray-500
                                    ${formData[field.mapping] ? 'top-1 text-xs' : 'top-3.5 text-base'}
                                `}>
                                    {field.label} {field.required && <span className="text-red-500">*</span>}
                                </label>
                            )}
                        </div>
                    )}

                    {/* Radio/Checkbox always have top labels for clarity */}
                    {(field.type === 'radio' || field.type === 'checkbox') && labelStyle === 'inside' && (
                         <label className="block text-sm font-bold text-slate-600 mb-1">
                            {field.label} {field.required && <span className="text-red-500">*</span>}
                        </label>
                    )}

                    {field.type === 'radio' && ( <div className="space-y-2 mt-1"> {field.options?.map(opt => ( <label key={opt} className="flex items-center gap-2 text-slate-700 cursor-pointer"> <input type="radio" name={field.mapping} value={opt} onChange={e => handleChange(field.mapping, e.target.value, field.type)} required={field.required} className="w-4 h-4" style={{ accentColor: themeColor }} /> {opt} </label> ))} </div> )}
                    {field.type === 'checkbox' && ( <div className="space-y-2 mt-1"> {field.options?.map(opt => ( <label key={opt} className="flex items-center gap-2 text-slate-700 cursor-pointer"> <input type="checkbox" value={opt} onChange={e => handleChange(field.mapping, e.target.value, field.type)} className="w-4 h-4 rounded" style={{ accentColor: themeColor }} /> {opt} </label> ))} </div> )}
                </div>
            </div>
            ))}
        </div>
        {config.design?.consents && (
            <div className="space-y-3 pt-4 border-t border-slate-100 mt-6">
                {(['terms', 'privacy', 'marketing', 'thirdParty'] as const).map((key) => {
                    const consent = config.design?.consents?.[key];
                    if(!consent || !consent.active) return null;
                    return (
                        <div key={key} className="flex items-start gap-2">
                            <input type="checkbox" id={`consent-${key}`} checked={consents[key] || false} onChange={e => handleConsentChange(key, e.target.checked)}
                                className="mt-1 w-4 h-4 rounded border-gray-300" style={{ accentColor: themeColor }}/>
                            <div className="flex-1">
                                <label htmlFor={`consent-${key}`} className="text-sm text-slate-600 cursor-pointer block leading-tight">
                                    {consent.required && <span className="text-red-500 font-bold mr-1">(필수)</span>}
                                    {consent.label}
                                </label>
                            </div>
                            <button type="button" onClick={() => openConsentModal(consent.label, consent.text)} className="text-xs text-slate-400 underline whitespace-nowrap hover:text-slate-600">전문보기</button>
                        </div>
                    );
                })}
            </div>
        )}
        <button 
            type="submit" 
            disabled={submitting} 
            className={`w-full py-4 font-bold text-lg shadow-lg transition-all mt-6 flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 hover:-translate-y-1 ${borderRadiusClass}`}
            style={{ backgroundColor: btnColor, color: btnTextColor }}
        >
          {submitting ? <Loader2 className="animate-spin" /> : <>{btnText} <ArrowRight size={20} /></>}
        </button>
    </form>
  );

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200">
      <header className="absolute top-0 w-full py-6 px-4 z-20">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold text-white flex items-center gap-2 drop-shadow-md">
            <ShieldCheck style={{ color: themeColor }} /> Legal Flow
          </h1>
          <Link to="/login" className="text-white/80 hover:text-white text-sm font-medium">전문가 로그인</Link>
        </div>
      </header>
      
      <div className="relative pt-32 pb-20 px-4 overflow-hidden">
        {config.design?.heroImage ? (
            <div className="absolute inset-0 z-0"><div className="absolute inset-0 bg-slate-950/80 z-10"></div><img src={config.design.heroImage} className="w-full h-full object-cover" alt="Background" /></div>
        ) : (
            <div className="absolute inset-0 z-0 bg-gradient-to-b from-slate-900 to-slate-950"></div>
        )}
        <div className="max-w-6xl mx-auto relative z-10 grid md:grid-cols-2 gap-12 items-center">
            <div className={`${textAlignMap[config.design?.heroTitleStyle?.textAlign || 'left']}`}>
              <span className="inline-block px-4 py-1.5 rounded-full font-bold text-sm mb-6 border" style={{ backgroundColor: `${themeColor}30`, color: themeColor, borderColor: `${themeColor}50` }}>{config.title}</span>
              <h1 className={titleClasses} style={titleStyle}>{config.design?.heroTitle || config.title}</h1>
              <p className={subtitleClasses} style={subtitleStyle}>{config.design?.heroSubtitle || config.description}</p>
              {config.design?.formStyle === 'layer' && (
                  <button onClick={() => setIsFormOpen(true)} className={`px-8 py-4 font-bold text-lg shadow-lg transition-all hover:-translate-y-1 text-white ${borderRadiusClass}`} style={{ backgroundColor: themeColor }}>
                      {config.design.floatingButtonText || '상담 신청하기'}
                  </button>
              )}
              
              {/* Features Section */}
              {config.design?.features && config.design.features.length > 0 && (
                  <div className={`border-t border-white/10 pt-8 mt-8 ${config.design.featuresLayout === 'vertical' ? 'flex flex-col space-y-8' : 'grid grid-cols-1 md:grid-cols-3 gap-8'}`}>
                      {config.design.features.map((feat, idx) => (
                          <div key={idx} className={`${config.design.featuresLayout === 'vertical' ? 'flex items-start gap-4' : 'text-center md:text-left'}`}>
                              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-4 shrink-0" style={{ color: themeColor }}>
                                  <ShieldCheck size={24} />
                              </div>
                              <div>
                                <h4 className="font-bold text-white text-lg mb-2">{feat.title}</h4>
                                <p className="text-sm text-slate-400">{feat.desc}</p>
                              </div>
                          </div>
                      ))}
                  </div>
              )}
            </div>
            
            <div className="hidden md:block"></div> 
        </div>
      </div>
      
      {((config.design?.detailImages && config.design.detailImages.length > 0) || config.design?.detailText) && (
        <div className="w-full bg-white text-slate-800 py-16">
            <div className="max-w-3xl mx-auto px-4">
                {config.design.detailImages?.map((img, idx) => (<img key={idx} src={img} alt="" className="w-full h-auto block mb-4" />))}
                {config.design.detailText && (<div className="prose prose-lg max-w-none whitespace-pre-wrap leading-relaxed">{config.design.detailText}</div>)}
            </div>
        </div>
      )}

      {(!config.design?.formStyle || config.design.formStyle === 'static') && (
          <div className="bg-slate-50 py-16 px-4">
              <div className={`max-w-md mx-auto bg-white p-8 shadow-xl border border-slate-200 text-slate-900 ${borderRadiusClass.replace('rounded-','rounded-2xl').replace('rounded-full','rounded-3xl')}`}>
                  <div className="w-full h-2 rounded-full mb-6" style={{ background: themeColor }}></div>
                  <h3 className="text-2xl font-bold mb-2 text-center">무료 진단 신청</h3>
                  <p className="text-center text-slate-500 mb-8 text-sm">입력하신 정보는 100% 비밀이 보장됩니다.</p>
                  {FormComponent}
              </div>
          </div>
      )}

      {config.design?.formStyle === 'floating' && (
          <button onClick={() => setIsFormOpen(true)} className="fixed bottom-6 right-6 px-6 py-4 rounded-full font-bold shadow-2xl z-40 transition-transform hover:scale-105 flex items-center gap-2 text-white" style={{ backgroundColor: themeColor }}>
              <PenTool size={20} /> {config.design.floatingButtonText || '상담 신청'}
          </button>
      )}

      {(isFormOpen && (config.design?.formStyle === 'layer' || config.design?.formStyle === 'floating')) && (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
              <div className={`bg-white w-full max-w-md shadow-2xl text-slate-900 relative max-h-[90vh] flex flex-col ${borderRadiusClass.replace('rounded-','rounded-2xl').replace('rounded-full','rounded-3xl')}`}>
                  <button onClick={() => setIsFormOpen(false)} className="absolute -top-3 -right-3 p-2 bg-slate-700 rounded-full text-white z-10"><X size={16} /></button>
                  <div className="p-8 overflow-y-auto custom-scrollbar">
                      <h3 className="text-2xl font-bold mb-2 text-center">무료 진단 신청</h3>
                      <p className="text-center text-slate-500 mb-8 text-sm">입력하신 정보는 100% 비밀이 보장됩니다.</p>
                      {FormComponent}
                  </div>
              </div>
          </div>
      )}

      {modalOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
                  <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                      <h3 className="font-bold text-slate-800 flex items-center gap-2"><FileText size={18} className="text-slate-500" />{modalContent.title}</h3>
                      <button onClick={() => setModalOpen(false)} className="p-1 rounded-full hover:bg-gray-200 text-slate-500 transition-colors"><X size={20} /></button>
                  </div>
                  <div className="p-6 overflow-y-auto custom-scrollbar"><p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{modalContent.text}</p></div>
                  <div className="p-4 border-t border-gray-100 bg-gray-50 text-right"><button onClick={() => setModalOpen(false)} className="px-6 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold hover:bg-slate-700 transition-colors">확인</button></div>
              </div>
          </div>
      )}
    </div>
  );
};

export default LandingPage;
