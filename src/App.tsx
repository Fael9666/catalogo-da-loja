import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Layers } from 'lucide-react';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp, 
  FirestoreError 
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { db, auth } from './lib/firebase';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import LoginModal from './components/LoginModal';
import AdminPanel from './components/AdminPanel';
import CategoriesPage from './components/CategoriesPage';
import { Product, AppState } from './types';

export default function App() {
  const [state, setState] = useState<AppState>({
    glitchLevel: 0,
    isCrashed: false,
    cartCount: 0,
    isAdmin: false,
    currentPage: 'home'
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{id: string, name: string, order?: number}[]>([]);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // Fetch products and categories from Firebase
  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    
    const unsubscribeProducts = onSnapshot(q, (snapshot) => {
      const productList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];
      setProducts(productList);
    }, (error: FirestoreError) => {
      console.error("Firestore Error:", error);
    });

    const catQ = query(collection(db, 'categories'));
    const unsubscribeCategories = onSnapshot(catQ, (snapshot) => {
       const catList = snapshot.docs.map(doc => ({
         id: doc.id,
         ...doc.data()
       })) as any[];
       catList.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
       if(catList.length > 0) setCategories(catList);
       else {
         // Fallback if empty database
         const fallback = [
          "BEM-ESTAR", "ACESSÓRIOS", "ELETRÓNICOS", "INFANTIL", "MODA ÍNTIMA", 
          "MODA FEMININA", "MODA MASCULINA", "MODA INFANTIL E JUVENIL", 
          "UTILIDADES PRO LAR", "VARIEDADES E PRESENTES", "BELEZA E AUTOCUIDADO"
         ];
         setCategories(fallback.map((name, index) => ({ id: `default-${index}`, name, order: index })));
       }
    });

    return () => {
       unsubscribeProducts();
       unsubscribeCategories();
    };
  }, []);

  const handleAddProduct = async (newProduct: Omit<Product, 'id'>) => {
    try {
      await addDoc(collection(db, 'products'), {
        ...newProduct,
        createdAt: serverTimestamp()
      });
      alert('Produto salvo no Firebase com sucesso!');
    } catch (error) {
      console.error('Erro ao adicionar produto:', error);
      alert('Falha ao salvar produto no Firebase. Verifique se o acesso está autorizado.');
    }
  };

  const handleLogin = async (user: string, pass: string) => {
    if (user === 'variedadesvintecinco' && pass === '71937193') {
      // Liberar acesso visual ao painel front-end primeiro
      setState(prev => ({ ...prev, isAdmin: true }));
      try {
        // Tentativa de login anônimo no Firebase para obter permissão de escrita
        await signInAnonymously(auth);
      } catch (error) {
        console.warn("Auth Firebase não habilitado. Você visualizará o painel, mas edições no DB requerem permissão:", error);
      }
    }
  };

  return (
    <div className="min-h-screen relative bg-[#0a0a0a]">
      {/* Background scanlines */}
      <div className="absolute inset-0 opacity-5 pointer-events-none scanlines z-0"></div>

      <Navbar 
        cartCount={state.cartCount} 
        isAdmin={state.isAdmin} 
        onOpenLogin={() => setIsLoginOpen(true)} 
        currentPage={state.currentPage}
        onNavigate={(page) => {
          setState(prev => ({ ...prev, currentPage: page }));
          setTimeout(() => window.scrollTo({ top: 0, behavior: 'instant' }), 10);
        }}
      />

      <main className="max-w-7xl mx-auto px-10 py-20 relative z-20">
        {state.currentPage === 'home' && (
          <>
            {/* Admin Panel */}
            {state.isAdmin && (
              <AdminPanel 
                onAddProduct={handleAddProduct} 
                onLogout={() => setState(prev => ({ ...prev, isAdmin: false }))} 
              />
            )}

            {/* Hero Section */}
            <div className="flex flex-col gap-5 max-w-4xl border border-[#2563eb]/30 border-l-8 border-l-[#3b82f6] px-8 py-8 md:py-10 bg-[#0f172a]/80 backdrop-blur-md shadow-[0_0_40px_rgba(59,130,246,0.3)] rounded-r-xl w-full mx-auto mb-16 text-center md:text-left">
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

            {/* Product Grid - Grouped by Category */}
            {categories.map((cat) => {
              const catProducts = products.filter(p => p.category === cat.name);
              if (catProducts.length === 0) return null;
              
              return (
                <div key={cat.id} className="mb-20">
                  <div className="flex justify-center mb-10 pb-4 border-b border-white/10">
                     <h3 className="text-2xl font-serif italic text-white uppercase tracking-widest">{cat.name}</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {catProducts.map((product) => (
                      <ProductCard 
                        key={product.id} 
                        product={product}
                        isAdmin={state.isAdmin}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {state.currentPage === 'categoryView' && state.selectedCategory && (
           <div className="space-y-12">
              <div className="flex justify-between items-center mb-10 pb-4 border-b border-red-500/20">
                 <h2 className="text-4xl font-serif italic text-red-500 uppercase tracking-widest" style={{ textShadow: '0 0 10px rgba(239,68,68,0.5)' }}>{state.selectedCategory}</h2>
                 <button 
                  onClick={() => {
                     setState(prev => ({ ...prev, currentPage: 'categories' }));
                     setTimeout(() => window.scrollTo({ top: 0, behavior: 'instant' }), 10);
                  }}
                  className="px-4 py-2 bg-zinc-900/80 border border-red-500/30 font-mono text-red-500 text-sm uppercase tracking-widest hover:bg-red-500 hover:text-white transition-colors"
                 >
                   Voltar
                 </button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {products.filter(p => p.category === state.selectedCategory).map((product) => (
                  <ProductCard 
                    key={product.id} 
                    product={product}
                    isAdmin={state.isAdmin}
                  />
                ))}
                {products.filter(p => p.category === state.selectedCategory).length === 0 && (
                  <div className="col-span-full py-12 text-center font-mono text-zinc-500 uppercase tracking-widest">
                    Nenhum produto nesta categoria
                  </div>
                )}
              </div>
           </div>
        )}

        {state.currentPage === 'categories' && (
          <CategoriesPage 
            isAdmin={state.isAdmin} 
            onCategorySelect={(categoryName) => {
               setState(prev => ({ ...prev, currentPage: 'categoryView', selectedCategory: categoryName }));
               setTimeout(() => window.scrollTo({ top: 0, behavior: 'instant' }), 10);
            }}
          />
        )}
      </main>

      <LoginModal 
        isOpen={isLoginOpen} 
        onClose={() => setIsLoginOpen(false)} 
        onLogin={handleLogin} 
      />

      {/* Footer */}
      <footer className="mt-40 border-t border-white/10 py-12 px-10 bg-[#0a0a0a] z-20 relative">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
               <h1 className="text-2xl font-serif italic text-white tracking-widest uppercase">Catálogo</h1>
               <p className="text-[10px] font-mono text-[#ef4444] font-bold uppercase tracking-widest">Variedades Vinte Cinco</p>
            </div>
          </div>

          <div className="flex gap-12 text-[10px] font-mono text-zinc-500">
            <div className="flex flex-col gap-2">
              <div className="flex gap-1">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="w-3 h-1 bg-cyan-500"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
