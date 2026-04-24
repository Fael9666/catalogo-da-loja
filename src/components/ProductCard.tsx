import React from 'react';
import { motion } from 'motion/react';
import { ShoppingCart, Heart, X } from 'lucide-react';
import { Product } from '../types';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface ProductCardProps {
  product: Product;
  isAdmin?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, isAdmin }) => {
  const handleDelete = async () => {
    try {
      await deleteDoc(doc(db, 'products', product.id));
    } catch (error) {
      console.error('Erro ao excluir produto:', error);
      // alert may also be blocked, we can leave it or remove it, let's remove alert too just in case
    }
  };

  return (
    <motion.div
      whileHover={{ scale: 0.98 }}
      className="group relative bg-[#111] border border-white/5 p-6 flex flex-col justify-between overflow-hidden transition-all duration-300"
      id={`product-${product.id}`}
    >
      <div className="flex justify-end mb-2">
        <span className="font-mono text-base text-cyan-400 opacity-90 uppercase tracking-wider font-extrabold bg-black/60 px-3 py-1.5 rounded-md backdrop-blur-sm border border-cyan-500/20">
          {product.category}
        </span>
      </div>

      <div className="relative w-[226px] h-[281px] mx-auto bg-zinc-900/50 mb-6 flex shrink-0 items-center justify-center overflow-hidden border border-white/5">
        {isAdmin && (
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(); }}
            className="absolute top-2 right-2 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.9)] rounded-full p-1.5 z-20 hover:scale-110 active:scale-95 transition-transform flex items-center justify-center"
            title="Excluir Produto"
          >
            <X size={20} strokeWidth={4} color="#ff0000" style={{ filter: "drop-shadow(0 0 3px rgba(255,0,0,0.8))" }} />
          </button>
        )}
        {(product.images && product.images.length > 0) || (product as any).image ? (
          <img src={product.images && product.images.length > 0 ? product.images[0] : (product as any).image} alt={product.name} className="h-full w-full object-contain" />
        ) : (
          <div className="text-8xl font-serif italic font-black text-white/10 select-none">
            ?
          </div>
        )}
        <div className="absolute inset-0 border-2 border-cyan-500/10 mix-blend-screen skew-x-1 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      </div>

      <div className="space-y-2 flex-grow flex flex-col justify-end">
        <div className="flex justify-center w-full">
          <h2 className="text-3xl text-center font-serif text-white mb-1 transition-all whitespace-pre-wrap">
            {product.name}
          </h2>
        </div>
        <div className="flex items-baseline mt-2 mb-4">
          <span className="text-base font-mono text-zinc-400 mr-1">R$</span>
          <span className="text-2xl font-bold text-white tracking-tighter">
            {product.price.toString().replace(/R\$\s*/gi, '').trim()}
          </span>
        </div>
        <div className="h-[1px] w-full bg-white/10"></div>
      </div>

      <button
        className="mt-6 w-full bg-white text-black py-3.5 text-sm font-bold uppercase tracking-[0.2em] hover:bg-cyan-400 transition-colors flex items-center justify-center gap-2"
      >
        <span className="font-black">VER ITEM</span>
      </button>
    </motion.div>
  );
};

export default ProductCard;
