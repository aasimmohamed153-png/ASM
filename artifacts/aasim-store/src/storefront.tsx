import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { useLocation } from 'wouter';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  CupSoda,
  Droplets,
  Heart,
  Leaf,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  Menu,
  Milk,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  SoapDispenserDroplet,
  Store,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  type CartLine,
  type Category,
  type Product,
} from './catalog';
import { db, firebaseAvailable, firebaseSetupHint } from './firebase';

const categoryIconMap: Record<Category, LucideIcon> = {
  'atta-rice-dal': Wheat,
  'oil-ghee': Droplets,
  'dairy-bread-eggs': Milk,
  'fruits-vegetables': Leaf,
  'snacks-beverages': CupSoda,
  'household-cleaning': Sparkles,
  'personal-care': SoapDispenserDroplet,
  'baby-care': Heart,
};

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;
const readDevice = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
};

function SetupNotice({ detail }: { detail?: string }) {
  return (
    <div className="mx-auto my-8 flex max-w-3xl gap-3 rounded-2xl border border-[#dfc983] bg-[#fff7d9] p-4 text-[#5d4612] shadow-sm">
      <CircleAlert className="mt-0.5 shrink-0" size={19} />
      <div>
        <p className="font-semibold">Store connection needs a quick setup</p>
        <p className="mt-1 text-sm leading-6">{detail ?? firebaseSetupHint} The customer catalog and orders are never replaced with demo data.</p>
      </div>
    </div>
  );
}

function ProductArt({ product, compact = false }: { product: Product; compact?: boolean }) {
  const Icon = categoryIconMap[product.category];
  if (product.image) {
    return <img src={product.image} alt={product.name} className={`h-full w-full object-cover ${compact ? '' : 'rounded-[1.2rem]'}`} />;
  }
  return (
    <div className={`flex h-full w-full items-center justify-center bg-[#e4eedc] text-[#25513c] ${compact ? '' : 'rounded-[1.2rem]'}`}>
      <div className="relative">
        <Icon size={compact ? 25 : 58} strokeWidth={1.25} />
        {!compact && <span className="absolute -bottom-3 -right-3 rounded-full bg-[#e2a52b] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#173b31]">fresh</span>}
      </div>
    </div>
  );
}

function ProductCard({
  product,
  qty,
  wished,
  onAdd,
  onChangeQty,
  onToggleWish,
}: {
  product: Product;
  qty: number;
  wished: boolean;
  onAdd: () => void;
  onChangeQty: (change: number) => void;
  onToggleWish: () => void;
}) {
  return (
    <article className="group relative flex flex-col rounded-[1.25rem] border border-[#e3dfd1] bg-[#fffdf8] p-3 shadow-[0_5px_18px_rgba(36,55,39,.05)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(36,55,39,.10)]" data-testid={`card-product-${product.id}`}>
      <button type="button" onClick={onToggleWish} className="focus-ring absolute right-5 top-5 z-10 rounded-full bg-[#fffdf8]/90 p-2 text-[#25513c] shadow-sm backdrop-blur" aria-label={`${wished ? 'Remove' : 'Add'} ${product.name} ${wished ? 'from' : 'to'} wishlist`} data-testid={`button-wishlist-${product.id}`}>
        <Heart size={17} fill={wished ? 'currentColor' : 'none'} />
      </button>
      <div className="aspect-[1.18] overflow-hidden rounded-[1.15rem]"><ProductArt product={product} /></div>
      <div className="flex flex-1 flex-col px-1 pt-3">
        <p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#718273]">{CATEGORY_LABELS[product.category]}</p>
        <h3 className="mt-1 min-h-[2.7rem] text-[15px] font-semibold leading-5 text-[#173b31]">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#718273]">{product.desc}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <span className="font-display text-xl font-semibold text-[#173b31]">{money(product.price)}</span>
            {product.mrp > product.price && <span className="ml-1.5 text-xs text-[#9ba69b] line-through">{money(product.mrp)}</span>}
          </div>
          {product.stock <= 0 ? (
            <span className="rounded-full bg-[#f7e1d9] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#a44e3e]">Sold out</span>
          ) : qty > 0 ? (
            <div className="flex items-center gap-1 rounded-full bg-[#173b31] p-1 text-[#fffdf8]">
              <button type="button" onClick={() => onChangeQty(-1)} className="focus-ring rounded-full p-1" aria-label={`Remove one ${product.name}`} data-testid={`button-decrease-${product.id}`}><Minus size={14} /></button>
              <span className="min-w-5 text-center text-xs font-bold" data-testid={`text-quantity-${product.id}`}>{qty}</span>
              <button type="button" onClick={() => onChangeQty(1)} className="focus-ring rounded-full p-1" aria-label={`Add one ${product.name}`} data-testid={`button-increase-${product.id}`}><Plus size={14} /></button>
            </div>
          ) : (
            <button type="button" onClick={onAdd} className="button-pop focus-ring rounded-full bg-[#e2a52b] px-3 py-2 text-xs font-bold text-[#173b31]" data-testid={`button-add-${product.id}`}>Add</button>
          )}
        </div>
      </div>
    </article>
  );
}

function StoreHeader({ query, setQuery, cartCount, wishlistCount, onCart, onWishlist, onMenu }: {
  query: string;
  setQuery: (value: string) => void;
  cartCount: number;
  wishlistCount: number;
  onCart: () => void;
  onWishlist: () => void;
  onMenu: () => void;
}) {
  const [, navigate] = useLocation();
  return (
    <>
      <div className="border-b border-[#dfe1d5] bg-[#173b31] px-4 py-2 text-center text-[11px] font-semibold tracking-wide text-[#f5e9bf]">
        Local delivery across Coimbatore · Same-day slots from 7am to 9pm
      </div>
      <header className="sticky top-0 z-30 border-b border-[#e3dfd1]/80 bg-[#fbf8ef]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 lg:px-8">
          <button type="button" onClick={onMenu} className="focus-ring rounded-full p-2 text-[#173b31] md:hidden" aria-label="Open menu" data-testid="button-open-menu"><Menu size={21} /></button>
          <button type="button" onClick={() => navigate('/')} className="flex shrink-0 items-center gap-2 text-left" data-testid="button-home-logo">
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#e2a52b] text-[#173b31] shadow-[3px_3px_0_#b86c26]"><Store size={22} strokeWidth={2.2} /></span>
            <span className="hidden sm:block"><span className="block font-display text-xl font-semibold leading-none text-[#173b31]">Aasim Store</span><span className="mt-1 block text-[10px] font-bold uppercase tracking-[.16em] text-[#718273]">Your local basket</span></span>
          </button>
          <div className="hidden items-center gap-1 rounded-full bg-[#e9efdf] px-3 py-2 text-xs font-semibold text-[#25513c] lg:flex"><MapPin size={14} /><span>Coimbatore</span><ChevronDown size={13} /></div>
          <label className="group flex min-w-0 flex-1 items-center rounded-full border border-[#dfe1d5] bg-[#f4f5ea] px-4 py-2.5 transition-colors focus-within:border-[#e2a52b] focus-within:bg-[#fffdf8]">
            <Search size={18} className="shrink-0 text-[#718273]" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search atta, milk, tomatoes..." className="min-w-0 flex-1 bg-transparent px-2.5 text-sm text-[#173b31] outline-none placeholder:text-[#8c9a8c]" data-testid="input-search-products" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="rounded-full p-1 text-[#718273]" data-testid="button-clear-search"><X size={15} /></button>}
          </label>
          <button type="button" onClick={onWishlist} className="focus-ring relative hidden rounded-full p-2 text-[#25513c] sm:block" aria-label="Open wishlist" data-testid="button-open-wishlist"><Heart size={21} fill={wishlistCount > 0 ? 'currentColor' : 'none'} /><span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-[#b95239] px-1 text-center text-[9px] font-bold text-[#fffdf8]" data-testid="text-wishlist-count">{wishlistCount}</span></button>
          <button type="button" onClick={onCart} className="button-pop focus-ring relative flex items-center gap-2 rounded-full bg-[#173b31] px-3 py-2.5 text-[#fffdf8]" aria-label="Open cart" data-testid="button-open-cart"><ShoppingBag size={19} /><span className="hidden text-xs font-bold sm:inline">Cart</span><span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e2a52b] px-1 text-[10px] font-bold text-[#173b31]" data-testid="text-cart-count">{cartCount}</span></button>
        </div>
      </header>
    </>
  );
}

function CartDrawer({ open, lines, products, onClose, onChangeQty, onRemove, onCheckout }: {
  open: boolean;
  lines: CartLine[];
  products: Product[];
  onClose: () => void;
  onChangeQty: (id: string, change: number) => void;
  onRemove: (id: string) => void;
  onCheckout: () => void;
}) {
  const total = lines.reduce((sum, line) => sum + (products.find((product) => product.id === line.id)?.price ?? 0) * line.qty, 0);
  return open ? (
    <div className="fixed inset-0 z-50 bg-[#173b31]/35 backdrop-blur-[2px]" onClick={onClose}>
      <aside className="drawer-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-[#e3dfd1] bg-[#fbf8ef] shadow-[-20px_0_60px_rgba(23,59,49,.18)]" onClick={(event) => event.stopPropagation()} aria-label="Shopping cart" data-testid="drawer-cart">
        <div className="flex items-center justify-between border-b border-[#e3dfd1] px-5 py-5"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#718273]">Aasim Store</p><h2 className="font-display text-2xl font-semibold text-[#173b31]">Your basket</h2></div><button type="button" onClick={onClose} className="focus-ring rounded-full p-2 text-[#173b31]" aria-label="Close cart" data-testid="button-close-cart"><X size={20} /></button></div>
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center pb-16 text-center"><div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#e4eedc] text-[#25513c]"><ShoppingBag size={27} /></div><h3 className="font-display text-xl text-[#173b31]">Your basket is waiting</h3><p className="mt-2 max-w-[230px] text-sm leading-6 text-[#718273]">Add the everyday things you need, and we’ll get them moving.</p></div>
          ) : lines.map((line) => {
            const product = products.find((item) => item.id === line.id);
            if (!product) return null;
            return <div key={line.id} className="flex gap-3 border-b border-[#e3dfd1] py-4" data-testid={`row-cart-${line.id}`}><div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl"><ProductArt product={product} compact /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-[#173b31]">{product.name}</p><p className="mt-1 text-xs text-[#718273]">{money(product.price)} each</p><div className="mt-2 flex items-center gap-2"><button type="button" onClick={() => onChangeQty(line.id, -1)} className="rounded-full border border-[#d8dacd] p-1 text-[#173b31]" aria-label={`Remove one ${product.name}`} data-testid={`button-cart-decrease-${line.id}`}><Minus size={13} /></button><span className="min-w-5 text-center text-xs font-bold" data-testid={`text-cart-quantity-${line.id}`}>{line.qty}</span><button type="button" onClick={() => onChangeQty(line.id, 1)} className="rounded-full border border-[#d8dacd] p-1 text-[#173b31]" aria-label={`Add one ${product.name}`} data-testid={`button-cart-increase-${line.id}`}><Plus size={13} /></button><button type="button" onClick={() => onRemove(line.id)} className="ml-2 text-[11px] font-semibold text-[#b95239]" data-testid={`button-cart-remove-${line.id}`}>Remove</button></div></div><p className="text-sm font-bold text-[#173b31]">{money(product.price * line.qty)}</p></div>;
          })}
        </div>
        <div className="border-t border-[#e3dfd1] bg-[#f4f5ea] px-5 py-5"><div className="mb-3 flex items-center justify-between text-sm"><span className="text-[#718273]">Subtotal</span><strong className="font-display text-2xl text-[#173b31]" data-testid="text-cart-subtotal">{money(total)}</strong></div><p className="mb-4 flex items-center gap-1.5 text-xs text-[#718273]"><Check size={14} className="text-[#3b7b48]" /> Free delivery on orders above ₹499</p><button type="button" onClick={onCheckout} disabled={lines.length === 0} className="button-pop w-full rounded-full bg-[#e2a52b] px-4 py-3.5 text-sm font-bold text-[#173b31]" data-testid="button-proceed-checkout">Continue to checkout <ArrowRight className="ml-1 inline" size={16} /></button></div>
      </aside>
    </div>
  ) : null;
}

function CheckoutDialog({ open, total, onClose, onSubmit, submitting, error }: {
  open: boolean;
  total: number;
  onClose: () => void;
  onSubmit: (customer: { name: string; phone: string; address: string }) => void;
  submitting: boolean;
  error: string;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#173b31]/45 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label="Checkout">
      <div className="w-full max-w-lg rounded-[1.5rem] border border-[#e3dfd1] bg-[#fbf8ef] p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#718273]">Almost there</p><h2 className="mt-1 font-display text-3xl text-[#173b31]">Where should we bring it?</h2><p className="mt-1 text-sm text-[#718273]">Cash on delivery · Coimbatore only for now</p></div><button type="button" onClick={onClose} className="rounded-full p-2 text-[#173b31]" aria-label="Close checkout" data-testid="button-close-checkout"><X size={19} /></button></div>
        <form className="mt-6 space-y-4" onSubmit={(event) => { event.preventDefault(); onSubmit({ name, phone, address }); }}>
          <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Full name</span><input required minLength={2} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" placeholder="Your name" data-testid="input-checkout-name" /></label>
          <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Phone number</span><input required minLength={8} value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" placeholder="98765 43210" inputMode="tel" data-testid="input-checkout-phone" /></label>
          <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Delivery address</span><textarea required minLength={6} value={address} onChange={(event) => setAddress(event.target.value)} className="w-full resize-none rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" rows={3} placeholder="House no, street, area, Coimbatore" data-testid="input-checkout-address" /></label>
          <div className="flex items-center justify-between rounded-xl bg-[#e4eedc] px-4 py-3 text-sm"><span className="text-[#718273]">Pay at your door</span><strong className="font-display text-2xl text-[#173b31]" data-testid="text-checkout-total">{money(total)}</strong></div>
          {error && <p className="flex gap-2 rounded-xl bg-[#f7e1d9] p-3 text-xs leading-5 text-[#8e3f32]" data-testid="status-checkout-error"><CircleAlert size={15} className="shrink-0" />{error}</p>}
          <div className="flex gap-3 pt-1"><button type="button" onClick={onClose} className="flex-1 rounded-full border border-[#d8dacd] px-4 py-3 text-sm font-bold text-[#25513c]" data-testid="button-cancel-checkout">Back</button><button disabled={submitting} type="submit" className="button-pop flex-[1.5] rounded-full bg-[#173b31] px-4 py-3 text-sm font-bold text-[#fffdf8]" data-testid="button-place-order">{submitting ? <><LoaderCircle size={16} className="mr-2 inline animate-spin" /> Placing order</> : 'Place order'}</button></div>
        </form>
      </div>
    </div>
  );
}

export default function Storefront() {
  const [, navigate] = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [firebaseError, setFirebaseError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [wishlist, setWishlist] = useState<string[]>(() => readDevice('aasim-device-wishlist', []));
  const [cart, setCart] = useState<CartLine[]>(() => readDevice('aasim-device-cart', []));
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [orderError, setOrderError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
const [chatOpen, setChatOpen] = useState(false);
const [chatMessage, setChatMessage] = useState('');
const [chatLoading, setChatLoading] = useState(false);
const [chatMessages, setChatMessages] = useState<
  { role: 'user' | 'assistant'; text: string }[]
>([]);
  useEffect(() => {
    if (!firebaseAvailable || !db) {
      setLoading(false);
      return;
    }
    const unsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Product)).sort((a, b) => a.name.localeCompare(b.name)));
      setLoading(false);
    }, () => {
      setFirebaseError('We could not read the live catalog. Check your Firebase project and published rules.');
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => { window.localStorage.setItem('aasim-device-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { window.localStorage.setItem('aasim-device-wishlist', JSON.stringify(wishlist)); }, [wishlist]);

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'all' || product.category === category;
    const normalized = query.toLowerCase().trim();
    return matchesCategory && (!normalized || `${product.name} ${product.desc} ${CATEGORY_LABELS[product.category]}`.toLowerCase().includes(normalized));
  }), [category, products, query]);
  const bestsellers = useMemo(() => products.filter((product) => product.featured).slice(0, 5), [products]);
  const visibleProducts = wishlistOpen ? filteredProducts.filter((product) => wishlist.includes(product.id)) : filteredProducts;
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cart.reduce((sum, line) => sum + (products.find((product) => product.id === line.id)?.price ?? 0) * line.qty, 0);

  const changeQty = (id: string, change: number) => {
    setCart((current) => current.flatMap((line) => {
      if (line.id !== id) return [line];
      const product = products.find((item) => item.id === id);
      const next = Math.min(product?.stock ?? line.qty + change, line.qty + change);
      return next > 0 ? [{ ...line, qty: next }] : [];
    }));
  };
  const addProduct = (id: string) => setCart((current) => current.some((line) => line.id === id) ? current.map((line) => line.id === id ? { ...line, qty: line.qty + 1 } : line) : [...current, { id, qty: 1 }]);
  const toggleWishlist = (id: string) => setWishlist((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  
const placeOrder = async (customer: { name: string; phone: string; address: string }) => {
  if (!db || cart.length === 0) return;

  setSubmitting(true);
  setOrderError('');

  try {
    const orderItems = cart.map((line) => {
      const product = products.find((item) => item.id === line.id);

      return {
        productId: line.id,
        name: product?.name ?? 'Product',
        qty: line.qty,
        price: product?.price ?? 0,
      };
    });

    await addDoc(collection(db, 'orders'), {
      customer,
      items: orderItems,
      total: cartTotal,
      status: 'new',
      placedAt: serverTimestamp(),
    });

    try {
      const response = await fetch(
        'https://akbaraas.app.n8n.cloud/webhook/website-order-notification',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            customer,
            items: orderItems,
            total: cartTotal,
          }),
        }
      );

      if (!response.ok) {
        console.error('Email notification request failed');
      }
    } catch (notificationError) {
      console.error('Email notification failed:', notificationError);
    }

    setCart([]);
    setCheckoutOpen(false);
    setCartOpen(false);
    setConfirmation('Your order has been received successfully!');
  } catch {
    setOrderError(
      'The order could not be sent. Please check the Firebase rules and try again.'
    );
  } finally {
    setSubmitting(false);
  }
};

const sendChatMessage = async () => {
  if (!chatMessage.trim() || chatLoading) return;

  const message = chatMessage.trim();

  setChatMessages((current) => [
    ...current,
    { role: 'user', text: message },
  ]);

  setChatMessage('');
  setChatLoading(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });

    if (!response.ok) throw new Error('Chat request failed');

    const data = await response.json();

    setChatMessages((current) => [
      ...current,
      { role: 'assistant', text: data.reply || 'Please try again.' },
    ]);
  } catch {
    setChatMessages((current) => [
      ...current,
      { role: 'assistant', text: 'Sorry! Connection error. Please try again.' },
    ]);
  } finally {
    setChatLoading(false);
  }
};
  const categories = Object.keys(CATEGORY_LABELS) as Category[];
  return (
    <div className="store-shell noise paper-grid bg-[#fbf8ef]">
      <StoreHeader query={query} setQuery={setQuery} cartCount={cartCount} wishlistCount={wishlist.length} onCart={() => { setCartOpen(true); setWishlistOpen(false); }} onWishlist={() => { setWishlistOpen((value) => !value); setCategory('all'); window.scrollTo({ top: 460, behavior: 'smooth' }); }} onMenu={() => setMenuOpen(true)} />
      {menuOpen && <div className="fixed inset-0 z-40 bg-[#173b31]/35 md:hidden" onClick={() => setMenuOpen(false)}><div className="h-full w-72 bg-[#fbf8ef] p-5" onClick={(event) => event.stopPropagation()}><div className="mb-7 flex items-center justify-between"><span className="font-display text-2xl text-[#173b31]">Browse</span><button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" data-testid="button-close-menu"><X size={20} /></button></div><div className="space-y-1">{categories.map((item) => <button type="button" key={item} onClick={() => { setCategory(item); setMenuOpen(false); window.scrollTo({ top: 500, behavior: 'smooth' }); }} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#25513c]" data-testid={`button-mobile-category-${item}`}>{CATEGORY_LABELS[item]}<ChevronRight size={16} /></button>)}</div><div className="mt-8 rounded-2xl bg-[#e4eedc] p-4 text-sm leading-6 text-[#25513c]"><Phone size={17} className="mb-2" /><strong>Need help?</strong><br />Call the store team at 0422 400 1188.</div></div></div>}

      <main>
        <section className="relative overflow-hidden bg-[#173b31] text-[#fffdf8]">
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full border-[36px] border-[#e2a52b]/25" /><div className="absolute -bottom-24 left-[36%] h-64 w-64 rounded-full border-[28px] border-[#6b9658]/20" />
          <div className="relative mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:py-20 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-8 lg:py-24">
            <div className="fade-up max-w-2xl"><p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#e2a52b]"><span className="h-2 w-2 rounded-full bg-[#e2a52b]" /> Fresh from the neighbourhood</p><h1 className="font-display text-5xl leading-[.98] tracking-[-.03em] sm:text-7xl">Good food,<br /><span className="text-[#e2a52b]">close to home.</span></h1><p className="mt-6 max-w-md text-base leading-7 text-[#d0dfcf] sm:text-lg">Your dependable Coimbatore grocery run — familiar brands, honest prices, and a store team that knows the lane.</p><div className="mt-8 flex flex-wrap gap-3"><button type="button" onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })} className="button-pop rounded-full bg-[#e2a52b] px-5 py-3.5 text-sm font-bold text-[#173b31]" data-testid="button-shop-now">Shop the shelves <ArrowRight className="ml-1 inline" size={16} /></button><span className="flex items-center gap-2 rounded-full border border-[#e0ebd9]/20 px-4 py-3 text-xs font-semibold text-[#d0dfcf]"><Clock3 size={15} /> Doorstep in your chosen slot</span></div></div>
            <div className="relative mx-auto w-full max-w-md fade-up stagger-2"><div className="rounded-[2rem] border border-[#e0ebd9]/15 bg-[#28513f] p-3 shadow-[0_25px_70px_rgba(0,0,0,.2)]"><div className="grid grid-cols-2 gap-3"><div className="flex aspect-square flex-col justify-between rounded-[1.4rem] bg-[#f2d47a] p-5 text-[#173b31]"><Leaf size={26} /><span className="font-display text-2xl leading-none">Farm<br />first.</span></div><div className="flex aspect-square flex-col justify-between rounded-[1.4rem] bg-[#e4eedc] p-5 text-[#173b31]"><ShoppingBag size={27} /><span className="font-display text-2xl leading-none">Picked<br />for you.</span></div><div className="col-span-2 flex items-center justify-between rounded-[1.4rem] bg-[#b95239] p-5 text-[#fffdf8]"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#f9d7c8]">Today’s promise</p><p className="mt-1 font-display text-2xl">No market maze.</p></div><ArrowRight size={28} /></div></div></div></div>
          </div>
        </section>

        {!firebaseAvailable && <SetupNotice />}
        {firebaseAvailable && firebaseError && <SetupNotice detail={firebaseError} />}
        <section className="mx-auto max-w-7xl px-5 pt-8 lg:px-8" aria-label="Store benefits"><div className="grid gap-3 sm:grid-cols-3"><div className="flex items-center gap-3 rounded-2xl border border-[#dfe1d5] bg-[#f4f5ea] p-4"><div className="rounded-xl bg-[#e2a52b] p-2 text-[#173b31]"><Clock3 size={18} /></div><div><p className="text-sm font-bold text-[#173b31]">Reliable slots</p><p className="text-xs text-[#718273]">You choose the time</p></div></div><div className="flex items-center gap-3 rounded-2xl border border-[#dfe1d5] bg-[#f4f5ea] p-4"><div className="rounded-xl bg-[#d2e5cc] p-2 text-[#25513c]"><LockKeyhole size={18} /></div><div><p className="text-sm font-bold text-[#173b31]">Pay at your door</p><p className="text-xs text-[#718273]">Simple cash on delivery</p></div></div><div className="flex items-center gap-3 rounded-2xl border border-[#dfe1d5] bg-[#f4f5ea] p-4"><div className="rounded-xl bg-[#f4ddd2] p-2 text-[#a44e3e]"><Phone size={18} /></div><div><p className="text-sm font-bold text-[#173b31]">Real people</p><p className="text-xs text-[#718273]">Local help when needed</p></div></div></div></section>

        <section className="mx-auto max-w-7xl px-5 pt-14 lg:px-8"><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-[#718273]">Start with a shelf</p><h2 className="mt-2 font-display text-3xl text-[#173b31] sm:text-4xl">What are you picking up?</h2></div><button type="button" onClick={() => { setCategory('all'); setWishlistOpen(false); }} className="hidden items-center gap-1 text-sm font-bold text-[#25513c] sm:flex" data-testid="button-view-all-categories">See everything <ChevronRight size={17} /></button></div><div className="mt-6 flex gap-3 overflow-x-auto pb-2">{categories.map((item) => { const Icon = categoryIconMap[item]; return <button type="button" key={item} onClick={() => { setCategory(item); setWishlistOpen(false); document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' }); }} className={`button-pop flex min-w-[130px] flex-col items-start gap-3 rounded-2xl border p-4 text-left ${category === item && !wishlistOpen ? 'border-[#173b31] bg-[#173b31] text-[#fffdf8]' : 'border-[#dfe1d5] bg-[#fffdf8] text-[#25513c]'}`} data-testid={`button-category-${item}`}><span className={`rounded-xl p-2 ${category === item && !wishlistOpen ? 'bg-[#e2a52b] text-[#173b31]' : 'bg-[#e4eedc]'}`}><Icon size={21} /></span><span className="whitespace-nowrap text-xs font-bold">{CATEGORY_LABELS[item]}</span></button>; })}</div></section>

        {loading ? <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 py-14 sm:grid-cols-4 lg:px-8">{[1, 2, 3, 4].map((item) => <div key={item} className="h-72 animate-pulse rounded-[1.25rem] bg-[#e8e8dc]" />)}</section> : products.length === 0 ? <SetupNotice detail="No products are published yet. The store owner can sign in to /admin and seed the starter catalog or add products." /> : <>
          {!wishlistOpen && bestsellers.length > 0 && <section className="mx-auto max-w-7xl px-5 pt-14 lg:px-8"><div className="mb-6 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-[#718273]">The neighbourhood favourites</p><h2 className="mt-2 font-display text-3xl text-[#173b31]">Often in the basket</h2></div><span className="hidden rounded-full bg-[#e4eedc] px-3 py-1.5 text-xs font-bold text-[#25513c] sm:block">Popular locally</span></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{bestsellers.map((product) => <ProductCard key={product.id} product={product} qty={cart.find((line) => line.id === product.id)?.qty ?? 0} wished={wishlist.includes(product.id)} onAdd={() => addProduct(product.id)} onChangeQty={(change) => changeQty(product.id, change)} onToggleWish={() => toggleWishlist(product.id)} />)}</div></section>}
          <section id="catalog" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 lg:px-8"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-[#718273]">{wishlistOpen ? 'Saved for later' : query ? `Showing results for “${query}”` : 'From our shelves'}</p><h2 className="mt-2 font-display text-3xl text-[#173b31]">{wishlistOpen ? 'Your wishlist' : category === 'all' ? 'All groceries' : CATEGORY_LABELS[category]}</h2></div><span className="rounded-full border border-[#dfe1d5] px-3 py-1.5 text-xs font-semibold text-[#718273]">{visibleProducts.length} items</span></div><div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{visibleProducts.map((product, index) => <div className={`fade-up stagger-${Math.min(index % 4 + 1, 3)}`} key={product.id}><ProductCard product={product} qty={cart.find((line) => line.id === product.id)?.qty ?? 0} wished={wishlist.includes(product.id)} onAdd={() => addProduct(product.id)} onChangeQty={(change) => changeQty(product.id, change)} onToggleWish={() => toggleWishlist(product.id)} /></div>)}</div>{visibleProducts.length === 0 && <div className="rounded-3xl border border-dashed border-[#cbd3c1] bg-[#f4f5ea] p-12 text-center"><Heart className="mx-auto text-[#718273]" /><h3 className="mt-4 font-display text-2xl text-[#173b31]">{wishlistOpen ? 'Nothing saved yet' : 'No shelves match that search'}</h3><p className="mt-2 text-sm text-[#718273]">{wishlistOpen ? 'Tap the heart on a product to keep it close.' : 'Try a different name or browse every category.'}</p><button type="button" onClick={() => { setQuery(''); setCategory('all'); setWishlistOpen(false); }} className="mt-5 rounded-full bg-[#173b31] px-4 py-2.5 text-xs font-bold text-[#fffdf8]" data-testid="button-reset-catalog">Show all groceries</button></div>}</section>
        </>}
      </main>
      <footer className="bg-[#173b31] px-5 py-12 text-[#d0dfcf] lg:px-8"><div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-[1.5fr_1fr_1fr]"><div><div className="flex items-center gap-2 text-[#fffdf8]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e2a52b] text-[#173b31]"><Store size={19} /></span><span className="font-display text-xl">Aasim Store</span></div><p className="mt-4 max-w-xs text-sm leading-6 text-[#adc5b0]">A small, dependable grocery shop for the everyday rhythm of Coimbatore.</p></div><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#e2a52b]">Find us</p><p className="mt-3 text-sm leading-6 text-[#adc5b0]">RS Puram · Gandhipuram<br />Coimbatore, Tamil Nadu</p></div><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#e2a52b]">Store team</p><button type="button" onClick={() => navigate('/admin')} className="mt-3 flex items-center gap-2 text-sm text-[#adc5b0] hover:text-[#fffdf8]" data-testid="button-open-admin">Owner sign in <ArrowRight size={15} /></button></div></div><div className="mx-auto mt-10 max-w-7xl border-t border-[#d0dfcf]/15 pt-5 text-xs text-[#8fae95]">© 2026 Aasim Store · Made for the neighbourhood.</div></footer>
      {/* Aasim Store AI Chat */}
<div className="fixed bottom-5 right-5 z-[80]">
  {chatOpen && (
    <div className="mb-3 flex h-[420px] w-[320px] flex-col overflow-hidden rounded-2xl border border-[#dfe1d5] bg-[#fffdf8] shadow-2xl">
      <div className="flex items-center justify-between bg-[#173b31] p-4 text-white">
        <div>
          <p className="font-bold">Aasim Store Assistant</p>
          <p className="text-xs text-[#d0dfcf]">AI Customer Support</p>
        </div>
        <button onClick={() => setChatOpen(false)} aria-label="Close chat">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {chatMessages.length === 0 && (
          <p className="rounded-xl bg-[#e4eedc] p-3 text-sm text-[#25513c]">
            வணக்கம்! Aasim Store-க்கு வரவேற்கிறோம். என்ன உதவி வேண்டும்?
          </p>
        )}

        {chatMessages.map((item, index) => (
          <div
            key={index}
            className={`max-w-[85%] rounded-xl p-3 text-sm ${
              item.role === 'user'
                ? 'ml-auto bg-[#173b31] text-white'
                : 'bg-[#e4eedc] text-[#25513c]'
            }`}
          >
            {item.text}
          </div>
        ))}

        {chatLoading && (
          <p className="text-xs text-[#718273]">AI பதில் அளிக்கிறது...</p>
        )}
      </div>

      <form
        className="flex gap-2 border-t border-[#e3dfd1] p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void sendChatMessage();
        }}
      >
        <input
          value={chatMessage}
          onChange={(event) => setChatMessage(event.target.value)}
          placeholder="உங்கள் கேள்வியை எழுதுங்கள்..."
          className="min-w-0 flex-1 rounded-full border px-3 py-2 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={chatLoading || !chatMessage.trim()}
          className="rounded-full bg-[#e2a52b] p-3 text-[#173b31] disabled:opacity-50"
          aria-label="Send message"
        >
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  )}

  <button
    type="button"
    onClick={() => setChatOpen((value) => !value)}
    className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e2a52b] text-[#173b31] shadow-xl"
    aria-label="Open AI chat"
  >
    <Sparkles size={25} />
  </button>
</div>
      <CartDrawer open={cartOpen} 
      lines={cart} products={products} onClose={() => setCartOpen(false)} onChangeQty={changeQty} onRemove={(id) => setCart((current) => current.filter((line) => line.id !== id))} onCheckout={() => { setOrderError(''); setCheckoutOpen(true); }} />
      <CheckoutDialog open={checkoutOpen} total={cartTotal} onClose={() => setCheckoutOpen(false)} onSubmit={placeOrder} submitting={submitting} error={orderError} />
      {confirmation && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#173b31]/55 p-4 backdrop-blur-sm"><div className="w-full max-w-md rounded-[1.5rem] bg-[#fbf8ef] p-7 text-center shadow-2xl"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#d2e5cc] text-[#25513c]"><Check size={31} /></div><p className="mt-5 text-xs font-bold uppercase tracking-[.16em] text-[#718273]">Order received</p><h2 className="mt-2 font-display text-3xl text-[#173b31]">Thank you, neighbour.</h2><p className="mt-3 text-sm leading-6 text-[#718273]" data-testid="text-order-confirmation">{confirmation}</p><button type="button" onClick={() => setConfirmation('')} className="mt-7 w-full rounded-full bg-[#173b31] px-4 py-3 text-sm font-bold text-[#fffdf8]" data-testid="button-close-confirmation">Continue shopping</button></div></div>}
    </div>
  );
}