import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Plus, Image as ImageIcon, Package, DollarSign, Tag, ChevronDown } from 'lucide-react';
import { Product, Category } from '../types';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface AdminPanelProps {
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onLogout: () => void;
}

export default function AdminPanel({ onAddProduct, onLogout }: AdminPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isOpenSelect, setIsOpenSelect] = useState(false);

  // Fetch categories from Firebase
  useEffect(() => {
    const q = query(collection(db, 'categories'), orderBy('order', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const catList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Category[];
      catList.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setCategories(catList);
      
      // Auto-select first category if available and newProduct doesn't have one
      if (catList.length > 0 && !newProduct.category) {
        setNewProduct(prev => ({ ...prev, category: catList[0].name }));
      }
    }, (error) => {
      console.warn("Could not load categories for AdminPanel", error);
    });
    return () => unsubscribe();
  }, []);

  const [newProduct, setNewProduct] = useState<Omit<Product, 'id'>>({
    name: '',
    price: '',
    category: '',
    images: [] // Mudado para Array
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || activeSlot === null) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Define dimensions to exactly match 226x281 aspect ratio (using 2x for retina)
        const TARGET_WIDTH = 452; // 226 * 2
        const TARGET_HEIGHT = 562; // 281 * 2
        
        canvas.width = TARGET_WIDTH;
        canvas.height = TARGET_HEIGHT;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0a0a0a';
          ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
          
          const imgRatio = img.width / img.height;
          const targetRatio = TARGET_WIDTH / TARGET_HEIGHT;
          
          let drawWidth, drawHeight, offsetX, offsetY;
          
          // Use 'contain' scaling strategy to fit perfectly without cropping parts
          if (imgRatio > targetRatio) {
            // Image is wider, scale based on width
            drawWidth = TARGET_WIDTH;
            drawHeight = TARGET_WIDTH / imgRatio;
            offsetX = 0;
            offsetY = (TARGET_HEIGHT - drawHeight) / 2;
          } else {
            // Image is taller, scale based on height
            drawHeight = TARGET_HEIGHT;
            drawWidth = TARGET_HEIGHT * imgRatio;
            offsetX = (TARGET_WIDTH - drawWidth) / 2;
            offsetY = 0;
          }
          
          ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setNewProduct(prev => {
          const newImages = [...prev.images];
          newImages[activeSlot] = dataUrl;
          return { ...prev, images: newImages };
        });
        setIsUploading(false);
        setActiveSlot(null);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = (e: React.MouseEvent, indexToRemove: number) => {
    e.stopPropagation();
    setNewProduct(prev => {
      const newImages = [...prev.images];
      newImages.splice(indexToRemove, 1); // remove o item e empurra os outros para a esquerda
      return { ...prev, images: newImages };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newProduct.name && newProduct.price && newProduct.category) {
      
      // Limpa possível "R$" já digitado pelo usuário e garante o formato exato
      const cleanPrice = newProduct.price.replace(/^([rR]\$?\s*)/, '').trim();
      const finalPrice = `R$ ${cleanPrice}`;
      
      const finalName = newProduct.name.trim().toUpperCase();

      onAddProduct({ 
        ...newProduct, 
        name: finalName,
        price: finalPrice, 
        category: newProduct.category.toUpperCase(), // Garante que a categoria vai com o design correto
        images: newProduct.images.filter(Boolean) 
      });
      
      setNewProduct({
        name: '',
        price: '',
        category: categories.length > 0 ? categories[0].name : '',
        images: []
      });
      alert('Produto adicionado ao catálogo (Simulação)');
    } else {
      alert("Por favor, preencha nome, preço e categoria.");
    }
  };

  return (
    <div className="bg-[#111] border-2 border-cyan-500/20 p-8 mb-12 shadow-[12px_12px_0px_0px_rgba(0,255,249,0.05)]">
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/5">
        <div className="flex flex-col">
          <h2 className="text-2xl font-serif italic text-white uppercase tracking-widest">Painel Administrativo</h2>
          <span className="text-[10px] font-mono text-cyan-400">STATUS: TERMINAL_SESSION_ACTIVE</span>
        </div>
        <button
          onClick={onLogout}
          className="text-[10px] font-mono text-cyan-400 border border-cyan-500/30 px-3 py-1 hover:bg-cyan-500 hover:text-white transition-all uppercase tracking-widest"
        >
          Logout_Session
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="space-y-3">
          <label className="text-[10px] font-mono uppercase text-zinc-500 tracking-widest block text-center md:text-left">
            Adicionar Imagem do Produto (Até 12)
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 border-2 border-dashed border-white/10 p-4 bg-zinc-900 rounded">
            {[...Array(12)].map((_, index) => (
              <div 
                key={index}
                onClick={() => {
                  setActiveSlot(index);
                  fileInputRef.current?.click();
                }}
                className="group w-full aspect-[226/281] sm:max-w-[140px] mx-auto bg-[#0a0a0a] flex items-center justify-center cursor-pointer transition-all overflow-hidden rounded-md relative border border-white/5 hover:border-cyan-500/50 hover:scale-105"
                title={`Imagem ${index + 1}`}
              >
                {newProduct.images[index] ? (
                  <>
                    <img src={newProduct.images[index]} alt={`Slot ${index + 1}`} className="h-full w-full object-cover bg-black" />
                    <button
                      type="button"
                      onClick={(e) => handleRemoveImage(e, index)}
                      className="absolute top-1 right-1 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.9)] rounded-full p-1 z-20 hover:scale-110 active:scale-95 transition-transform flex items-center justify-center"
                    >
                      <X size={20} strokeWidth={4} color="#ff0000" style={{ filter: "drop-shadow(0 0 3px rgba(255,0,0,0.8))" }} />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center">
                    {(isUploading && activeSlot === index) ? (
                      <span className="text-[10px] text-cyan-400 font-bold animate-pulse">...</span>
                    ) : (
                      <ImageIcon size={32} className="text-[#3b82f6]" />
                    )}
                  </div>
                )}
              </div>
            ))}
            <input 
              type="file" 
              ref={fileInputRef} 
              accept="image/*" 
              className="hidden" 
              onChange={handleImageUpload} 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase text-zinc-500 tracking-widest">Nome do Produto</label>
          <div className="relative">
            <Package className="absolute left-3 top-3 text-zinc-600" size={14} />
            <textarea
              required
              rows={3}
              value={newProduct.name}
              onChange={(e) => {
                const lines = e.target.value.split('\n');
                const formatted = lines.map(line => line.match(/.{1,14}/g)?.join('\n') || '').join('\n');
                setNewProduct({ ...newProduct, name: formatted });
              }}
              className="w-full bg-zinc-900 border border-white/5 py-2 pl-10 pr-4 text-sm text-white focus:border-cyan-500/50 outline-none transition-all font-mono resize-none leading-relaxed"
              placeholder="Ex: VOID WATCH"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-mono uppercase text-zinc-500 tracking-widest">Preço (Valor Numérico)</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
            <input
              type="text"
              required
              value={newProduct.price}
              onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
              className="w-full bg-zinc-900 border border-white/5 py-2 pl-10 pr-4 text-sm text-white focus:border-cyan-500/50 outline-none transition-all font-mono"
              placeholder="Ex: 1.250"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-mono uppercase text-zinc-500 tracking-widest">Categoria</label>
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-white z-10 pointer-events-none" size={14} />
            
            {/* Custom Select Box */}
            <div 
              onClick={() => setIsOpenSelect(!isOpenSelect)}
              className="w-full bg-black border border-white/20 py-2 pl-10 pr-10 text-sm outline-none transition-all font-mono cursor-pointer text-white font-black h-[38px] flex items-center"
              style={{ background: '#000000', color: '#ffffff' }}
            >
              {newProduct.category || "SELECIONE A CATEGORIA"}
            </div>
            
            <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 text-white pointer-events-none transition-transform ${isOpenSelect ? 'rotate-180' : ''}`} size={14} />

            {/* Dropdown Menu */}
            {isOpenSelect && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-black border border-white/20 z-[99999] max-h-48 overflow-y-auto" style={{ background: '#000000' }}>
                {categories.map((cat) => (
                  <div 
                    key={cat.id}
                    onClick={() => {
                      setNewProduct({ ...newProduct, category: cat.name });
                      setIsOpenSelect(false);
                    }}
                    className="py-3 px-4 hover:bg-zinc-800 cursor-pointer font-mono text-white font-black text-sm uppercase border-b border-white/10 last:border-b-0"
                    style={{ color: '#ffffff', background: '#000000' }}
                  >
                    {cat.name}
                  </div>
                ))}
              </div>
            )}
            
            {/* Hidden native select for required form validation natively, optional but good for semantics if enclosed in a form, but here we can just skip it since handleSubmit validates */}
          </div>
        </div>

          <div className="space-y-1 pt-5">
             <button
              type="submit"
              className="w-full bg-cyan-500 text-black h-10 text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-2"
            >
              <Plus size={16} />
              ADICIONAR_AO_SISTEMA
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
