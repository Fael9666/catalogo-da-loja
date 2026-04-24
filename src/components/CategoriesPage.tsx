import React, { useState, useEffect, useRef } from 'react';
import { collection, addDoc, onSnapshot, query, doc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Category } from '../types';
import { Plus, Edit2, Check, X, Trash2, Settings, Hand } from 'lucide-react';

const DEFAULT_CATEGORIES = [
  "BEM-ESTAR",
  "ACESSÓRIOS",
  "ELETRÓNICOS",
  "INFANTIL",
  "MODA ÍNTIMA",
  "MODA FEMININA",
  "MODA MASCULINA",
  "MODA INFANTIL E JUVENIL",
  "UTILIDADES PRO LAR",
  "VARIEDADES E PRESENTES",
  "BELEZA E AUTOCUIDADO"
];

interface CategoriesPageProps {
  isAdmin: boolean;
  onCategorySelect?: (categoryName: string) => void;
}

export default function CategoriesPage({ isAdmin, onCategorySelect }: CategoriesPageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCatName, setNewCatName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [activeGearId, setActiveGearId] = useState<string | null>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  
  // State to hold the current item we want to swap
  const [swapSourceId, setSwapSourceId] = useState<string | null>(null);

  // Animação de descer automaticamente ao montar a página
  useEffect(() => {
    // Pequeno delay para a página renderizar inteira antes de iniciar o scroll
    const scrollTimer = setTimeout(() => {
      if (titleRef.current) {
        const element = titleRef.current;
        const targetPosition = element.getBoundingClientRect().top + window.scrollY;
        // Quase encostado na barra de cima (pequeno respiro de 15px)
        const offset = 15; 
        const startPosition = window.scrollY;
        const distance = targetPosition - startPosition - offset;
        const duration = 1500; // 1.5 segundos (bem devagar e cinematográfico)
        let start: number | null = null;
        
        const step = (timestamp: number) => {
          if (!start) start = timestamp;
          const progress = timestamp - start;
          
          // Função de Easing: easeInOutCubic (desacelera suavemente no final)
          const easeInOutCubic = (t: number) => 
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            
          const percentage = Math.min(progress / duration, 1);
          const easeProgress = easeInOutCubic(percentage);
          
          window.scrollTo(0, startPosition + distance * easeProgress);
          
          if (progress < duration) {
            window.requestAnimationFrame(step);
          }
        };
        
        window.requestAnimationFrame(step);
      }
    }, 600); // 600ms de delay para não atropelar a abertura da página e do Navbar
    
    return () => clearTimeout(scrollTimer);
  }, []);

  useEffect(() => {
    // Timeout of safety to ensure it never loads infinitely
    const fallbackTimeout = setTimeout(() => {
      if (loading) {
        setCategories(prev => prev.length ? prev : DEFAULT_CATEGORIES.map((name, index) => ({ id: `default-${index}`, name, order: index })));
        setLoading(false);
      }
    }, 2000);

    const q = query(collection(db, 'categories')); // Removed orderBy to fetch everything seamlessly
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        // Fallback visual contendo as categorias fixas (para visitantes) se o DB estiver vazio
        setCategories(DEFAULT_CATEGORIES.map((name, index) => ({ id: `default-${index}`, name, order: index })));

        // Se for admin, tenta gravar as categorias no banco de dados para torná-las editáveis
        if (isAdmin) {
          try {
            const batch = writeBatch(db);
            DEFAULT_CATEGORIES.forEach((cat, index) => {
              const docRef = doc(collection(db, 'categories'));
              batch.set(docRef, { name: cat, order: index });
            });
            await batch.commit();
          } catch (error) {
            console.error("Error seeding categories", error);
          }
        }
      } else {
        const catList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Category[];
        
        // Sort locally to avoid Firestore missing field exclusions
        catList.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        
        setCategories(catList);
      }
      setLoading(false);
      clearTimeout(fallbackTimeout);
    }, (error) => {
      console.warn("Firestore access error/denied for categories:", error);
      // Fallback em caso de erro de permissão (normal para visitantes que não logaram visualizando algo simulado)
      setCategories(DEFAULT_CATEGORIES.map((name, index) => ({ id: `default-${index}`, name, order: index })));
      setLoading(false);
      clearTimeout(fallbackTimeout);
    });

    return () => {
      unsubscribe();
      clearTimeout(fallbackTimeout);
    };
  }, [isAdmin]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    
    // Find lowest order to place the new category right at the start
    const currentMinOrder = categories.length > 0 
      ? Math.min(...categories.map(c => c.order ?? 0))
      : 0;
    
    try {
      await addDoc(collection(db, 'categories'), {
        name: newCatName.trim().toUpperCase(),
        order: currentMinOrder - 10 // Puts it before the very first item
      });
      setNewCatName("");
    } catch (error) {
      alert("Erro ao adicionar categoria.");
    }
  };

  const handleSwapClick = async (cat: Category) => {
    if (swapSourceId === null) {
      // First click: select the category to move
      setSwapSourceId(cat.id);
    } else {
      // Second click: swap with the selected category if it's different
      if (swapSourceId !== cat.id) {
        const sourceCat = categories.find(c => c.id === swapSourceId);
        const targetCat = cat;
        
        if (sourceCat && targetCat) {
          try {
            const batch = writeBatch(db);
            batch.update(doc(db, 'categories', sourceCat.id), { order: targetCat.order ?? 0 });
            batch.update(doc(db, 'categories', targetCat.id), { order: sourceCat.order ?? 0 });
            await batch.commit();
          } catch (error) {
            console.error("Erro ao trocar categorias:", error);
            alert("Erro ao mover a categoria. Tente novamente.");
          }
        }
      }
      // Always clear after second click (or clicking self to cancel)
      setSwapSourceId(null);
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditName(cat.name);
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return;
    try {
      await updateDoc(doc(db, 'categories', id), {
        name: editName.trim().toUpperCase()
      });
      setEditingId(null);
    } catch (error) {
      alert("Erro ao editar.");
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'categories', id));
      setActiveGearId(null);
    } catch (error) {
      alert("Erro ao deletar.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <div className="flex flex-col gap-5 max-w-4xl w-full border border-[#2563eb]/30 border-l-8 border-l-[#3b82f6] px-8 py-8 md:py-10 bg-[#0f172a]/80 backdrop-blur-md shadow-[0_0_40px_rgba(59,130,246,0.3)] rounded-r-xl mx-auto mb-16 text-center md:text-left">
        <div className="flex items-center justify-center md:justify-start gap-5 text-[#93c5fd] font-mono text-[16px] uppercase tracking-[0.4em] drop-shadow-md">
          <div className="relative flex items-center justify-center">
            <span className="relative z-10 text-[#ef4444] font-serif italic font-black text-6xl leading-none animate-pulse drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">
              !
            </span>
          </div>
          <span className="text-xl font-black tracking-[0.4em] text-white">Informação Importante</span>
        </div>
        <p className="text-[15px] sm:text-[18px] md:text-[19px] lg:text-[20px] font-mono leading-loose text-white uppercase tracking-[0.2em] font-black drop-shadow-lg max-w-4xl">
          ESSE CATÁLOGO NÃO É DE VENDAS ONLINE, É APENAS VISUAL.<br />
          GOSTOU DE ALGO?<br />
          NOS INFORME QUAL PRODUTO QUER COMPRAR E VAMOS SEPARÁ-LO<br />
          E DEIXAR RESERVADO PARA VOCÊ PASSAR EM NOSSA LOJA PARA PEGAR.
        </p>
      </div>

      <header className="mb-24 flex flex-col items-center text-center">
        <h2 className="text-7xl md:text-9xl font-serif italic font-black uppercase tracking-tighter leading-[0.8] text-[#1a1a1a] py-4 pointer-events-none select-none">
          VARIEDADES <br />
          <span>VINTE CINCO</span>
        </h2>
      </header>

      <div ref={titleRef} className="text-center space-y-6">
        <h2 className="text-4xl md:text-6xl font-serif italic text-white uppercase tracking-widest font-black">
          Selecione a <br/>
          <span className="text-[#3b82f6]">Categoria</span>
        </h2>
        <div className="w-full h-px bg-gradient-to-r from-transparent via-[#3b82f6] to-transparent opacity-50 relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-[#0a0a0a] border border-[#3b82f6] rotate-45"></div>
        </div>
        <p className="text-zinc-500 font-mono tracking-[0.2em] uppercase text-sm mt-8">todas categorias disponíveis</p>
      </div>

      {isAdmin && (
        <form onSubmit={handleAddCategory} className="bg-[#111] border border-cyan-500/20 p-6 rounded flex flex-col sm:flex-row gap-4 items-center">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="NOME DA NOVA CATEGORIA"
            className="flex-1 bg-transparent border-b-2 border-zinc-800 focus:border-cyan-500 text-white px-2 py-3 outline-none font-mono tracking-widest uppercase transition-colors"
          />
          <button type="submit" className="w-full sm:w-auto bg-cyan-600 hover:bg-cyan-500 text-white font-mono px-8 py-3 rounded tracking-widest uppercase flex items-center justify-center gap-2 transition-all">
            <Plus size={18} /> Adicionar
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center">
          <div className="w-8 h-8 border-2 border-t-[#3b82f6] border-white/10 rounded-full animate-spin"></div>
        </div>
      ) : (
        <div 
          className="grid grid-cols-1 sm:grid-cols-2 p-6 rounded gap-4"
          style={{ background: '#000000', isolation: 'isolate', zIndex: 10, position: 'relative' }}
        >
          {categories.map((cat) => (
            <div 
              key={cat.id} 
              onClick={() => {
                // If we are currently swapping another item (swap mode active) and clicked a different block, trigger swap
                if (swapSourceId !== null && swapSourceId !== cat.id) {
                  handleSwapClick(cat);
                } else if (swapSourceId === null && onCategorySelect && editingId !== cat.id) {
                  onCategorySelect(cat.name);
                }
              }}
              className={`group relative ${
                swapSourceId === cat.id 
                  ? 'border border-yellow-500' 
                  : swapSourceId 
                    ? 'border border-yellow-500/30 hover:border-yellow-500 cursor-pointer' // Highlight targets when swapping
                    : 'border border-transparent hover:border-[#3b82f6]/50 cursor-pointer'
              } transition-all flex items-center justify-between p-4 rounded overflow-hidden`}
              style={{ background: '#000000' }}
            >
              
              {editingId === cat.id ? (
                <div 
                  className="flex-1 flex gap-2 items-center z-10"
                  onClick={(e) => e.stopPropagation()} // Prevent block click from running when editing
                >
                  <input
                    autoFocus
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 bg-black border border-cyan-500/50 text-white font-bold px-3 py-1 outline-none font-mono tracking-widest uppercase text-sm"
                  />
                  <button onClick={() => saveEdit(cat.id)} className="text-green-500 hover:text-green-400 p-1">
                    <Check size={18} />
                  </button>
                  <button onClick={() => setEditingId(null)} className="text-zinc-500 hover:text-white p-1">
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <>
                  <span 
                    className="font-mono tracking-widest uppercase text-sm z-10 pl-2 pointer-events-none font-black"
                    style={{ color: '#ffffff' }}
                  >
                    {cat.name}
                  </span>
                  
                  {isAdmin && (
                    <div 
                      className="relative z-10 flex items-center gap-1"
                      onClick={(e) => {
                        // Se estivermos em modo de troca, e clica nestes botões, devemos propagar visualmente,
                        // mas se o clique for EXATAMENTE nestes botoes quando não tiver troca ativa, deve funcionar natural.
                        if (swapSourceId !== null) {
                          e.stopPropagation();
                          handleSwapClick(cat);
                        }
                      }}
                    >
                      {swapSourceId && swapSourceId !== cat.id && (
                        <div className="absolute right-24 whitespace-nowrap text-[10px] text-yellow-500 font-mono tracking-widest animate-pulse pointer-events-none">
                          CLIQUE AQUI PARA TROCAR
                        </div>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleSwapClick(cat); }}
                        className={`${swapSourceId === cat.id ? 'text-yellow-500 hover:text-yellow-400' : swapSourceId ? 'text-yellow-500/50' : 'text-zinc-400 hover:text-white'} p-2 rounded transition-colors`}
                        title={swapSourceId === cat.id ? "Cancelar troca" : swapSourceId ? "Trocar por esta" : "Mover posição"}
                      >
                        <Hand size={18} className={swapSourceId === cat.id ? "animate-bounce" : ""} />
                      </button>
                      
                      <button 
                        onClick={(e) => { e.stopPropagation(); setActiveGearId(activeGearId === cat.id ? null : cat.id); }} 
                        className="text-zinc-400 hover:text-white p-2 rounded transition-colors"
                      >
                        <Settings size={18} className={activeGearId === cat.id ? "rotate-90 transition-transform" : "transition-transform"} />
                      </button>
                      
                      {activeGearId === cat.id && (
                        <div 
                          className="absolute right-10 top-1/2 -translate-y-1/2 flex gap-2 bg-[#111] p-1 rounded border border-white/10 shadow-lg"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button onClick={() => { startEdit(cat); setActiveGearId(null); }} className="text-cyan-500 hover:text-cyan-400 hover:bg-white/5 p-2 rounded transition-colors" title="Editar">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => { deleteCategory(cat.id); setActiveGearId(null); }} className="text-red-500 hover:text-red-400 hover:bg-white/5 p-2 rounded transition-colors" title="Deletar">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
          {categories.length === 0 && !loading && (
            <div className="col-span-full py-12 text-center font-mono text-zinc-500 uppercase tracking-widest">
              Nenhuma categoria encontrada
            </div>
          )}
        </div>
      )}
    </div>
  );
}
