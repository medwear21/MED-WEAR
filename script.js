emailjs.init({
    publicKey: "_1EXHKpKktf4_MYOc"
});
/* =====================================================
   MEED WEAR — script.js
   Catalogue, panier, i18n (FR/AR), routage, modal produit

   PHP HAND-OFF NOTE:
   PRODUCTS below is the temporary data source. It is read
   only through loadProducts() (see PRODUCTS DATA SOURCE
   section). When the PHP backend exists, replace the body
   of loadProducts() with a fetch("api/products.php") call
   that returns JSON shaped exactly like the objects below
   (id, img, tag, price, sizes, name{fr,ar}, desc{fr,ar}).
   No other function in this file needs to change: renderProducts,
   openModal, and the cart all consume PRODUCTS through
   getProduct()/the PRODUCTS array, so swapping the source
   is a one-function change.
===================================================== */

(function () {
"use strict";

/* =====================================================
   PRODUCTS DATA SOURCE
   (fallback/static data — see PHP HAND-OFF NOTE above)
===================================================== */

const PRODUCTS_FALLBACK = [
    {
        id: "green",
        img: "./medwear-green.jpeg",
        tag: "tag-green",
        price: 4500,
        sizes: ["XS", "S", "M", "L", "XL"],
        name: { fr: "Tenue de bloc Verte", ar: "بدلة العمليات الخضراء" },
        desc: {
            fr: "Coupe unisexe, tissu respirant anti-taches, poche poitrine renforcée. Pensée pour de longues heures de garde.",
            ar: "قصة موحدة للجنسين، قماش قابل للتنفس ومقاوم للبقع، جيب صدر مقوى. مصممة لساعات العمل الطويلة."
        }
    },
    {
        id: "blue",
        img: "./medwear-blue.jpeg",
        tag: "tag-blue",
        price: 4500,
        sizes: ["XS", "S", "M", "L", "XL"],
        name: { fr: "Tenue de bloc Bleue", ar: "بدلة العمليات الزرقاء" },
        desc: {
            fr: "Col en V ergonomique, mobilité totale, finitions qui tiennent la distance au lavage 90°.",
            ar: "ياقة V مريحة، حرية حركة كاملة، تشطيبات تدوم مع الغسيل عند 90 درجة."
        }
    }
];

/* Mutable catalogue used by the whole app. Populated by
   loadProducts() at startup — see init(). Kept as `let`
   (not const) because the PHP-backed version will replace
   its contents after an async fetch. */
let PRODUCTS = PRODUCTS_FALLBACK.slice();

/* Swap this function's body for a fetch() to api/products.php
   once the backend exists. Must resolve to an array shaped
   like PRODUCTS_FALLBACK above. Keeping it async-returning
   (a Promise) now means init() already awaits it correctly,
   so the eventual PHP swap needs no changes anywhere else. */
/* products.php stores/returns image_path relative to the
   backend/ folder (e.g. "uploads/products/xxx.jpg"), but this
   page lives one level up, at the site root. A bare product.img
   value therefore has to be prefixed with "backend/" before it's
   usable as an <img src>. Absolute URLs (http/https/protocol-
   relative), root-relative paths ("/..."), and anything already
   prefixed with "backend/" or "./" are left untouched so this
   keeps working if the API response ever changes shape. */
function resolveImg(path) {
    if (!path) return "";
    if (/^(https?:)?\/\//i.test(path)) return path;
    if (path.charAt(0) === "/") return path;
    if (path.indexOf("backend/") === 0 || path.indexOf("./") === 0) return path;
    return "backend/" + path;
}

function loadProducts() {
    return fetch("backend/api/products.php")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Failed to load products");
            }

            return response.json();
        });
}


/* =====================================================
   PROMO CODES / DELIVERY
===================================================== */

const PROMO_CODES = {
    "MEDWEAR10": { type: "percent", value: 10 },
    "BIENVENUE": { type: "fixed", value: 500 },
    "BLOC500":   { type: "fixed", value: 500 }
};

const DELIVERY_FEE = 500;
const FREE_DELIVERY_THRESHOLD = 10000;

/* 58 wilayas with their delivery fee (DA). Edit freely — this is the
   single source of truth for delivery pricing across the whole site. */
let WILAYAS = [
    { id: 1,  name_fr: "Adrar",              name_ar: "أدرار",            delivery_fee: 1200 },
    { id: 2,  name_fr: "Chlef",               name_ar: "الشلف",            delivery_fee: 500 },
    { id: 3,  name_fr: "Laghouat",            name_ar: "الأغواط",          delivery_fee: 900 },
    { id: 4,  name_fr: "Oum El Bouaghi",      name_ar: "أم البواقي",        delivery_fee: 700 },
    { id: 5,  name_fr: "Batna",               name_ar: "باتنة",            delivery_fee: 700 },
    { id: 6,  name_fr: "Béjaïa",              name_ar: "بجاية",            delivery_fee: 600 },
    { id: 7,  name_fr: "Biskra",              name_ar: "بسكرة",            delivery_fee: 800 },
    { id: 8,  name_fr: "Béchar",              name_ar: "بشار",             delivery_fee: 1200 },
    { id: 9,  name_fr: "Blida",               name_ar: "البليدة",          delivery_fee: 400 },
    { id: 10, name_fr: "Bouira",              name_ar: "البويرة",          delivery_fee: 500 },
    { id: 11, name_fr: "Tamanrasset",         name_ar: "تمنراست",          delivery_fee: 1800 },
    { id: 12, name_fr: "Tébessa",             name_ar: "تبسة",             delivery_fee: 800 },
    { id: 13, name_fr: "Tlemcen",             name_ar: "تلمسان",           delivery_fee: 700 },
    { id: 14, name_fr: "Tiaret",              name_ar: "تيارت",            delivery_fee: 600 },
    { id: 15, name_fr: "Tizi Ouzou",          name_ar: "تيزي وزو",         delivery_fee: 500 },
    { id: 16, name_fr: "Alger",               name_ar: "الجزائر",          delivery_fee: 400 },
    { id: 17, name_fr: "Djelfa",              name_ar: "الجلفة",           delivery_fee: 600 },
    { id: 18, name_fr: "Jijel",               name_ar: "جيجل",             delivery_fee: 600 },
    { id: 19, name_fr: "Sétif",               name_ar: "سطيف",             delivery_fee: 600 },
    { id: 20, name_fr: "Saïda",               name_ar: "سعيدة",            delivery_fee: 700 },
    { id: 21, name_fr: "Skikda",              name_ar: "سكيكدة",           delivery_fee: 700 },
    { id: 22, name_fr: "Sidi Bel Abbès",      name_ar: "سيدي بلعباس",      delivery_fee: 700 },
    { id: 23, name_fr: "Annaba",              name_ar: "عنابة",            delivery_fee: 800 },
    { id: 24, name_fr: "Guelma",              name_ar: "قالمة",            delivery_fee: 800 },
    { id: 25, name_fr: "Constantine",         name_ar: "قسنطينة",          delivery_fee: 700 },
    { id: 26, name_fr: "Médéa",               name_ar: "المدية",           delivery_fee: 500 },
    { id: 27, name_fr: "Mostaganem",          name_ar: "مستغانم",          delivery_fee: 600 },
    { id: 28, name_fr: "M'Sila",              name_ar: "المسيلة",          delivery_fee: 600 },
    { id: 29, name_fr: "Mascara",             name_ar: "معسكر",            delivery_fee: 600 },
    { id: 30, name_fr: "Ouargla",             name_ar: "ورقلة",            delivery_fee: 900 },
    { id: 31, name_fr: "Oran",                name_ar: "وهران",            delivery_fee: 700 },
    { id: 32, name_fr: "El Bayadh",           name_ar: "البيض",            delivery_fee: 800 },
    { id: 33, name_fr: "Illizi",              name_ar: "إليزي",            delivery_fee: 1800 },
    { id: 34, name_fr: "Bordj Bou Arréridj",  name_ar: "برج بوعريريج",      delivery_fee: 600 },
    { id: 35, name_fr: "Boumerdès",           name_ar: "بومرداس",          delivery_fee: 400 },
    { id: 36, name_fr: "El Tarf",             name_ar: "الطارف",           delivery_fee: 800 },
    { id: 37, name_fr: "Tindouf",             name_ar: "تندوف",            delivery_fee: 1800 },
    { id: 38, name_fr: "Tissemsilt",          name_ar: "تيسمسيلت",         delivery_fee: 700 },
    { id: 39, name_fr: "El Oued",             name_ar: "الوادي",           delivery_fee: 900 },
    { id: 40, name_fr: "Khenchela",           name_ar: "خنشلة",            delivery_fee: 800 },
    { id: 41, name_fr: "Souk Ahras",          name_ar: "سوق أهراس",        delivery_fee: 800 },
    { id: 42, name_fr: "Tipaza",              name_ar: "تيبازة",           delivery_fee: 400 },
    { id: 43, name_fr: "Mila",                name_ar: "ميلة",             delivery_fee: 700 },
    { id: 44, name_fr: "Aïn Defla",           name_ar: "عين الدفلى",       delivery_fee: 500 },
    { id: 45, name_fr: "Naâma",               name_ar: "النعامة",          delivery_fee: 800 },
    { id: 46, name_fr: "Aïn Témouchent",      name_ar: "عين تموشنت",       delivery_fee: 700 },
    { id: 47, name_fr: "Ghardaïa",            name_ar: "غرداية",           delivery_fee: 900 },
    { id: 48, name_fr: "Relizane",            name_ar: "غليزان",           delivery_fee: 600 },
    { id: 49, name_fr: "Timimoun",            name_ar: "تيميمون",          delivery_fee: 1500 },
    { id: 50, name_fr: "Bordj Badji Mokhtar", name_ar: "برج باجي مختار",   delivery_fee: 1800 },
    { id: 51, name_fr: "Ouled Djellal",       name_ar: "أولاد جلال",       delivery_fee: 900 },
    { id: 52, name_fr: "Béni Abbès",          name_ar: "بني عباس",         delivery_fee: 1500 },
    { id: 53, name_fr: "In Salah",            name_ar: "عين صالح",         delivery_fee: 1500 },
    { id: 54, name_fr: "In Guezzam",          name_ar: "عين قزام",         delivery_fee: 1800 },
    { id: 55, name_fr: "Touggourt",           name_ar: "تقرت",             delivery_fee: 900 },
    { id: 56, name_fr: "Djanet",              name_ar: "جانت",             delivery_fee: 1800 },
    { id: 57, name_fr: "El M'Ghair",          name_ar: "المغير",           delivery_fee: 900 },
    { id: 58, name_fr: "El Meniaa",           name_ar: "المنيعة",          delivery_fee: 900 }
];


/* =====================================================
   I18N
===================================================== */

const I18N = {
    fr: {
        "nav.home": "Accueil",
        "nav.products": "Produits",
        "nav.delivery": "Livraison",
        "nav.contact": "Contact",
        "nav.cart": "Panier",

        "theme.dark": "Mode sombre",
        "theme.light": "Mode clair",

        "hero.eyebrow": "Tenues de bloc — collection 01",
        "hero.title": "Habiller la précision",
        "hero.titleEm": "du bloc opératoire",
        "hero.lead": "MED WEAR conçoit des tenues médicales pensées pour de longues heures de garde : tissu respirant, coupe nette, finitions qui tiennent la distance.",
        "hero.cta": "Acheter maintenant",
        "hero.ctaSecondary": "Voir les modèles",
        "hero.meta1": "Coloris disponibles",
        "hero.meta2": "Gamme de tailles",
        "hero.meta3": "Wilayas",

        "strip.1": "Tissu technique anti-taches",
        "strip.2": "Coupe unisexe",
        "strip.3": "Lavage 90° résistant",
        "strip.4": "Livraison nationale — DZ",

        "home.prodEyebrow": "La collection",
        "home.prodTitle": "Deux teintes, une exigence",
        "home.prodLead": "Chaque tenue est cousue pour résister au rythme du bloc : mobilité totale, poche poitrine renforcée, col en V ergonomique.",

        "bundle.eyebrow": "Offre MED WEAR",
        "bundle.title": "2 tenues achetées = la 3e offerte",
        "bundle.text": "Mélangez le vert et le bleu, choisissez vos tailles. La remise s'applique automatiquement au panier.",
        "bundle.cta": "Profiter de l'offre",

        "about.eyebrow": "La marque",
        "about.title": "MED WEAR",
        "about.lead": "Née de l'exigence du terrain médical, MED WEAR conçoit des tenues de bloc pensées avec des professionnels de santé.",
        "about.p1t": "Conçu avec le corps médical",
        "about.p1d": "Chaque détail est pensé pour le travail quotidien.",
        "about.p2t": "Tissu technique",
        "about.p2d": "Matière respirante et résistante.",
        "about.p3t": "Livré en Algérie",
        "about.p3d": "Expédition suivie dans les 58 wilayas.",

        "products.eyebrow": "Catalogue",
        "products.title": "Nos tenues de bloc",
        "products.lead": "Sélectionnez une taille, ajoutez au panier — livraison suivie sur toute l'Algérie.",
        "products.addBtn": "Ajouter au panier",

        "modal.sizeLabel": "Taille",
        "modal.qtyLabel": "Quantité",
        "modal.logoLabel": "Logo",
        "modal.logoDefault": "Logo MED WEAR par défaut",
        "modal.logoDefaultSub": "Brodé en usine, inclus",
        "modal.logoCustom": "Logo personnalisé",
        "modal.logoCustomSub": "Votre nom brodé — +300 DA",
        "modal.logoPlaceholder": "Nom ou texte à broder (max 20 caractères)",
        "modal.logoRequired": "Écrivez le texte à broder sur votre tenue.",
        "cart.logoDefault": "Logo par défaut",
        "cart.logoCustom": "Personnalisé",

        "cart.eyebrow": "Votre commande",
        "cart.title": "Panier",
        "cart.empty": "Votre panier est vide pour le moment.",
        "cart.emptyCta": "Découvrir les tenues",
        "cart.summary": "Résumé de la commande",
        "cart.subtotal": "Sous-total",
        "cart.delivery": "Frais de livraison",
        "cart.bundleDiscount": "Offre 2 + 1 gratuite",
        "cart.discount": "Remise",
        "cart.promoPh": "Code promo",
        "cart.promoBtn": "Appliquer",
        "cart.total": "Total",
        "cart.checkout": "Commander",
        "cart.deliveryNote": "Livraison estimée sous 2 à 4 jours ouvrables selon la wilaya.",

        "checkout.title": "Vos informations de livraison",
        "checkout.nom": "Nom",
        "checkout.prenom": "Prénom",
        "checkout.telephone": "Téléphone",
        "checkout.wilaya": "Wilaya",
        "checkout.wilayaPh": "Choisissez votre wilaya",
        "checkout.commune": "Commune",
        "checkout.adresse": "Adresse (optionnel)",
        "checkout.missing": "Merci de remplir vos nom, prénom, téléphone et wilaya.",
        "checkout.phoneInvalid": "Numéro de téléphone invalide.",

        "delivery.eyebrow": "Expédition",
        "delivery.title": "Livraison",
        "delivery.lead": "Produits + Livraison − Remise = Total.",
        "delivery.c1t": "Livraison standard",
        "delivery.c1d": "500 DA à domicile ou en point relais.",
        "delivery.c2t": "Livraison gratuite",
        "delivery.c2d": "Offerte dès 10 000 DA d'achat.",
        "delivery.c3t": "Délai",
        "delivery.c3d": "Entre 2 et 4 jours ouvrables.",
        "delivery.calcEyebrow": "Formule de calcul",
        "delivery.f1": "Produits",
        "delivery.f2": "Livraison",
        "delivery.f3": "Remise",
        "delivery.f4": "Total",

        "contact.eyebrow": "Une question ?",
        "contact.title": "Contactez-nous",
        "contact.name": "Nom complet",
        "contact.email": "Adresse e-mail",
        "contact.phone": "Téléphone",
        "contact.message": "Message",
        "contact.send": "Envoyer le message",
        "contact.sent": "Merci — votre message a bien été envoyé.",
        "contact.addressLabel": "Adresse",
        "contact.phoneLabel": "Téléphone",
        "contact.emailLabel": "E-mail",
        "contact.hoursLabel": "Horaires",
        "contact.hoursVal": "Dim–Jeu · 9h–17h",
        "contact.followLabel": "Suivez-nous",

        "footer.about": "Tenues de bloc médicales conçues pour la précision et l'endurance.",
        "footer.navTitle": "Navigation",
        "footer.contactTitle": "Contact",
        "footer.city": "Skikda, Algérie",
        "footer.rights": "Tous droits réservés",

        "toast.added": "ajoutée au panier",
        "toast.cartEmpty": "Votre panier est vide.",
        "toast.cartCount": "Votre panier contient",
        "toast.items": "article(s).",
        "toast.promoOk": "Code promo appliqué !",
        "toast.promoBad": "Code promo invalide.",
        "toast.orderOk": "Merci ! Votre commande a été enregistrée.",
        "toast.chooseSize": "Choisissez une taille."
    },

    ar: {
        "nav.home": "الرئيسية",
        "nav.products": "المنتجات",
        "nav.delivery": "التوصيل",
        "nav.contact": "اتصل بنا",
        "nav.cart": "السلة",

        "theme.dark": "الوضع الداكن",
        "theme.light": "الوضع الفاتح",

        "hero.eyebrow": "بدلات العمليات — مجموعة 01",
        "hero.title": "أناقة الدقة",
        "hero.titleEm": "في غرفة العمليات",
        "hero.lead": "تصمم MED WEAR بدلات طبية مدروسة لساعات العمل الطويلة: قماش قابل للتنفس، قصة أنيقة، وتشطيبات تدوم طويلاً.",
        "hero.cta": "تسوق الآن",
        "hero.ctaSecondary": "شاهد الموديلات",
        "hero.meta1": "ألوان متوفرة",
        "hero.meta2": "مقاسات متوفرة",
        "hero.meta3": "ولاية",

        "strip.1": "قماش تقني مضاد للبقع",
        "strip.2": "قصة موحدة للجنسين",
        "strip.3": "يتحمل الغسيل عند 90°",
        "strip.4": "توصيل وطني — الجزائر",

        "home.prodEyebrow": "المجموعة",
        "home.prodTitle": "لونان، ومعيار واحد للجودة",
        "home.prodLead": "كل بدلة مصنوعة لتتحمل إيقاع العمل: حرية حركة كاملة، جيب صدر مقوى، ياقة V مريحة.",

        "bundle.eyebrow": "عرض MED WEAR",
        "bundle.title": "اشترِ بدلتين واحصل على الثالثة مجانًا",
        "bundle.text": "امزج بين الأخضر والأزرق، واختر مقاساتك. يُطبَّق الخصم تلقائيًا في السلة.",
        "bundle.cta": "استفد من العرض",

        "about.eyebrow": "العلامة التجارية",
        "about.title": "MED WEAR",
        "about.lead": "وُلدت من متطلبات الميدان الطبي، تصمم MED WEAR بدلات العمليات بالتعاون مع أطقم طبية.",
        "about.p1t": "صُممت مع الطاقم الطبي",
        "about.p1d": "كل تفصيل مدروس للعمل اليومي.",
        "about.p2t": "قماش تقني",
        "about.p2d": "مادة قابلة للتنفس ومقاومة.",
        "about.p3t": "التوصيل داخل الجزائر",
        "about.p3d": "شحن متابع إلى 58 ولاية.",

        "products.eyebrow": "الكتالوج",
        "products.title": "بدلات العمليات لدينا",
        "products.lead": "اختر مقاسًا وأضف إلى السلة — توصيل متابع إلى كل الجزائر.",
        "products.addBtn": "أضف إلى السلة",

        "modal.sizeLabel": "المقاس",
        "modal.qtyLabel": "الكمية",
        "modal.logoLabel": "الشعار",
        "modal.logoDefault": "شعار MED WEAR الافتراضي",
        "modal.logoDefaultSub": "مطرز في المصنع، مُدرج في السعر",
        "modal.logoCustom": "شعار مخصص",
        "modal.logoCustomSub": "اسمك مطرز — +300 دج",
        "modal.logoPlaceholder": "الاسم أو النص المراد تطريزه (20 حرفًا كحد أقصى)",
        "modal.logoRequired": "اكتب النص الذي تريد تطريزه على بدلتك.",
        "cart.logoDefault": "شعار افتراضي",
        "cart.logoCustom": "مخصص",

        "cart.eyebrow": "طلبك",
        "cart.title": "السلة",
        "cart.empty": "سلتك فارغة حاليًا.",
        "cart.emptyCta": "اكتشف البدلات",
        "cart.summary": "ملخص الطلب",
        "cart.subtotal": "المجموع الفرعي",
        "cart.delivery": "رسوم التوصيل",
        "cart.bundleDiscount": "عرض 2 + 1 مجانًا",
        "cart.discount": "الخصم",
        "cart.promoPh": "رمز ترويجي",
        "cart.promoBtn": "تطبيق",
        "cart.total": "المجموع",
        "cart.checkout": "أطلب الآن",
        "cart.deliveryNote": "التوصيل المقدر خلال 2 إلى 4 أيام عمل حسب الولاية.",

        "checkout.title": "معلومات التوصيل الخاصة بك",
        "checkout.nom": "اللقب",
        "checkout.prenom": "الاسم",
        "checkout.telephone": "الهاتف",
        "checkout.wilaya": "الولاية",
        "checkout.wilayaPh": "اختر ولايتك",
        "checkout.commune": "البلدية",
        "checkout.adresse": "العنوان (اختياري)",
        "checkout.missing": "الرجاء إدخال اللقب والاسم والهاتف والولاية.",
        "checkout.phoneInvalid": "رقم هاتف غير صالح.",

        "delivery.eyebrow": "الشحن",
        "delivery.title": "التوصيل",
        "delivery.lead": "المنتجات + التوصيل − الخصم = المجموع.",
        "delivery.c1t": "توصيل عادي",
        "delivery.c1d": "500 دج إلى المنزل أو نقطة استلام.",
        "delivery.c2t": "توصيل مجاني",
        "delivery.c2d": "مجاني بداية من 10,000 دج.",
        "delivery.c3t": "المدة",
        "delivery.c3d": "بين 2 و4 أيام عمل.",
        "delivery.calcEyebrow": "طريقة الحساب",
        "delivery.f1": "المنتجات",
        "delivery.f2": "التوصيل",
        "delivery.f3": "الخصم",
        "delivery.f4": "المجموع",

        "contact.eyebrow": "لديك سؤال؟",
        "contact.title": "اتصل بنا",
        "contact.name": "الاسم الكامل",
        "contact.email": "البريد الإلكتروني",
        "contact.phone": "الهاتف",
        "contact.message": "الرسالة",
        "contact.send": "إرسال الرسالة",
        "contact.sent": "شكرًا — تم إرسال رسالتك بنجاح.",
        "contact.addressLabel": "العنوان",
        "contact.phoneLabel": "الهاتف",
        "contact.emailLabel": "البريد الإلكتروني",
        "contact.hoursLabel": "أوقات العمل",
        "contact.hoursVal": "الأحد–الخميس · 9ص–5م",
        "contact.followLabel": "تابعنا",

        "footer.about": "بدلات عمليات طبية مصممة للدقة والتحمل.",
        "footer.navTitle": "التصفح",
        "footer.contactTitle": "اتصل بنا",
        "footer.city": "البليدة، الجزائر",
        "footer.rights": "جميع الحقوق محفوظة",

        "toast.added": "أُضيفت إلى السلة",
        "toast.cartEmpty": "سلتك فارغة.",
        "toast.cartCount": "سلتك تحتوي على",
        "toast.items": "قطعة.",
        "toast.promoOk": "تم تطبيق الرمز الترويجي!",
        "toast.promoBad": "رمز ترويجي غير صالح.",
        "toast.orderOk": "شكرًا! تم تسجيل طلبك.",
        "toast.chooseSize": "الرجاء اختيار مقاس."
    }
};


/* =====================================================
   STATE
===================================================== */

let state = {
    lang: localStorage.getItem("medwear-lang") || "fr",
    cart: JSON.parse(localStorage.getItem("medwear-cart") || "[]")
};

let modalState = {
    productId: null,
    size: null,
    qty: 1,
    logoType: "default",
    customText: ""
};

const PERSONALIZATION_FEE = 300;


/* =====================================================
   HELPERS
===================================================== */

function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || key;
}

function money(n) {
    return n.toLocaleString("fr-FR") + " DA";
}

function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
}

function getProduct(id) {
    return PRODUCTS.find(function (p) { return p.id === id; });
}

function saveCart() {
    localStorage.setItem("medwear-cart", JSON.stringify(state.cart));
}

function cartTotalItems() {
    return state.cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
}


/* =====================================================
   TOAST
===================================================== */

function showToast(message) {
    const toast = document.getElementById("toast");
    const text = document.getElementById("toastText");

    if (!toast) return;

    if (text) {
        text.textContent = message;
    } else {
        toast.textContent = message;
    }

    toast.classList.add("show");

    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
        toast.classList.remove("show");
    }, 2500);
}


/* =====================================================
   THEME
===================================================== */

function applyTheme(theme) {
    const root = document.documentElement;

    if (theme === "dark") {
        root.classList.add("dark");
    } else {
        root.classList.remove("dark");
    }

    localStorage.setItem("medwear-theme", theme);

    const isDark = theme === "dark";
    const icon = isDark ? "☀" : "☾";
    const label = isDark ? t("theme.light") : t("theme.dark");

    document.querySelectorAll(".theme-icon").forEach(function (el) {
        el.textContent = icon;
    });

    document.querySelectorAll(".theme-label").forEach(function (el) {
        el.textContent = label;
    });
}

function initTheme() {
    const saved = localStorage.getItem("medwear-theme") ||
        (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

    applyTheme(saved);

    ["themeToggle", "themeToggleMobile"].forEach(function (id) {
        const btn = document.getElementById(id);
        if (!btn) return;

        btn.addEventListener("click", function () {
            const isDark = document.documentElement.classList.contains("dark");
            applyTheme(isDark ? "light" : "dark");
        });
    });
}


/* =====================================================
   I18N APPLY
===================================================== */

function applyI18n() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
        const key = el.getAttribute("data-i18n");
        el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
        const key = el.getAttribute("data-i18n-placeholder");
        el.setAttribute("placeholder", t(key));
    });

    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";

    document.querySelectorAll(".lang-switch button").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.lang === state.lang);
    });

    applyTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
}

function initLangSwitch() {
    document.querySelectorAll(".lang-switch button").forEach(function (btn) {
        btn.addEventListener("click", function () {
            state.lang = btn.dataset.lang;
            localStorage.setItem("medwear-lang", state.lang);

            applyI18n();
            renderAll();
        });
    });
}


/* =====================================================
   NAVIGATION / ROUTING
===================================================== */

function goToPage(pageId) {
    document.querySelectorAll(".page").forEach(function (page) {
        page.classList.remove("active");
    });

    const target = document.getElementById("page-" + pageId);
    if (target) target.classList.add("active");

    document.querySelectorAll("[data-nav]").forEach(function (link) {
        link.classList.toggle("active", link.dataset.nav === pageId);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });

    const mobilePanel = document.getElementById("mobilePanel");
    if (mobilePanel) mobilePanel.classList.remove("open");
}

function initNav() {
    document.querySelectorAll("[data-nav]").forEach(function (link) {
        link.addEventListener("click", function (e) {
            e.preventDefault();
            goToPage(link.dataset.nav);
        });
    });

    const hamburger = document.getElementById("hamburger");
    const mobilePanel = document.getElementById("mobilePanel");

    if (hamburger && mobilePanel) {
        hamburger.addEventListener("click", function () {
            mobilePanel.classList.toggle("open");
        });
    }

    goToPage("home");
}


/* =====================================================
   PRODUCT CARDS
===================================================== */

function buildProductCard(product) {
    const card = document.createElement("div");
    card.className = "product-card";
    /* Reserved for the DB primary key once PHP renders/queries
       this markup, e.g. data-id="<?php echo $row['id']; ?>" */
    card.dataset.id = product.id;

    card.innerHTML =
        '<div class="photo media-frame">' +
            '<span class="product-tag ' + product.tag + '">' + t("products.eyebrow") + '</span>' +
            /* src is reserved for the DB image path once dynamic,
               e.g. src="<?php echo htmlspecialchars($row['image_path']); ?>" */
            '<img class="real-photo" src="' + escapeHtml(resolveImg(product.img)) + '" alt="' + escapeHtml(product.name[state.lang]) + '">' +
        '</div>' +
        '<div class="product-body">' +
            '<h3>' + product.name[state.lang] + '</h3>' +
            '<p class="desc">' + product.desc[state.lang] + '</p>' +
            '<div class="product-sizes">' +
                product.sizes.map(function (s) {
                    return '<span class="size-pill">' + s + '</span>';
                }).join("") +
            '</div>' +
            '<div class="product-foot">' +
                '<span class="price">' + money(product.price) + '</span>' +
                '<button type="button" class="btn btn-primary open-modal-btn" data-product="' + product.id + '">' +
                    t("products.addBtn") +
                '</button>' +
            '</div>' +
        '</div>';

    card.querySelector(".open-modal-btn").addEventListener("click", function () {
        openModal(product.id);
    });

    return card;
}

function renderProducts() {
    ["productGrid", "productGridProducts"].forEach(function (id) {
        const grid = document.getElementById(id);
        if (!grid) return;

        grid.innerHTML = "";
        PRODUCTS.forEach(function (product) {
            grid.appendChild(buildProductCard(product));
        });
    });
}


/* =====================================================
   PRODUCT MODAL
===================================================== */

function updateModalPrice() {
    const product = getProduct(modalState.productId);
    if (!product) return;

    const fee = modalState.logoType === "custom" ? PERSONALIZATION_FEE : 0;
    document.getElementById("modalPrice").textContent = money(product.price + fee);
}

function openModal(productId) {
    const product = getProduct(productId);
    if (!product) return;

    modalState = {
        productId: productId,
        size: product.sizes[2] || product.sizes[0],
        qty: 1,
        logoType: "default",
        customText: ""
    };

    document.getElementById("modalImg").src = resolveImg(product.img);
    document.getElementById("modalImg").alt = product.name[state.lang];
    document.getElementById("modalImg").classList.add("real-photo");
    document.getElementById("modalTitle").textContent = product.name[state.lang];
    document.getElementById("modalDesc").textContent = product.desc[state.lang];
    document.getElementById("modalQtyVal").textContent = modalState.qty;
    updateModalPrice();

    const sizesWrap = document.getElementById("modalSizes");
    sizesWrap.innerHTML = "";

    product.sizes.forEach(function (size) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "size-option" + (size === modalState.size ? " active" : "");
        btn.textContent = size;

        btn.addEventListener("click", function () {
            modalState.size = size;
            sizesWrap.querySelectorAll(".size-option").forEach(function (b) {
                b.classList.remove("active");
            });
            btn.classList.add("active");
        });

        sizesWrap.appendChild(btn);
    });

    /* reset logo choice UI */
    const logoRadios = document.querySelectorAll('#modalLogoOptions input[name="logoType"]');
    logoRadios.forEach(function (radio) {
        radio.checked = radio.value === "default";
        radio.closest(".logo-choice").classList.toggle("active", radio.value === "default");
    });

    const customInput = document.getElementById("modalCustomText");
    customInput.value = "";
    customInput.style.display = "none";

    document.getElementById("overlay").classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    document.getElementById("overlay").classList.remove("open");
    document.body.style.overflow = "";
}

function initModal() {
    document.getElementById("modalClose").addEventListener("click", closeModal);

    document.getElementById("overlay").addEventListener("click", function (e) {
        if (e.target.id === "overlay") closeModal();
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closeModal();
    });

    document.getElementById("modalQtyMinus").addEventListener("click", function () {
        modalState.qty = Math.max(1, modalState.qty - 1);
        document.getElementById("modalQtyVal").textContent = modalState.qty;
    });

    document.getElementById("modalQtyPlus").addEventListener("click", function () {
        modalState.qty = Math.min(20, modalState.qty + 1);
        document.getElementById("modalQtyVal").textContent = modalState.qty;
    });

    const logoRadios = document.querySelectorAll('#modalLogoOptions input[name="logoType"]');
    const customInput = document.getElementById("modalCustomText");

    logoRadios.forEach(function (radio) {
        radio.addEventListener("change", function () {
            modalState.logoType = radio.value;

            document.querySelectorAll("#modalLogoOptions .logo-choice").forEach(function (choice) {
                choice.classList.remove("active");
            });
            radio.closest(".logo-choice").classList.add("active");

            customInput.style.display = radio.value === "custom" ? "" : "none";
            if (radio.value === "custom") customInput.focus();

            updateModalPrice();
        });
    });

    customInput.addEventListener("input", function () {
        modalState.customText = customInput.value.trim();
    });

    document.getElementById("modalAddBtn").addEventListener("click", function () {
        if (!modalState.size) {
            showToast(t("toast.chooseSize"));
            return;
        }

        if (modalState.logoType === "custom" && !modalState.customText.trim()) {
            showToast(t("modal.logoRequired"));
            customInput.focus();
            return;
        }

        addToCart(
            modalState.productId,
            modalState.size,
            modalState.qty,
            modalState.logoType,
            modalState.customText.trim()
        );
        closeModal();
    });
}


/* =====================================================
   WILAYAS (58) — select box + delivery fee lookup
===================================================== */

function getWilayaFee(id) {
    const w = WILAYAS.find(function (w) { return w.id === id; });
    return w ? w.delivery_fee : DELIVERY_FEE;
}

function renderWilayaOptions() {
    const select = document.getElementById("checkoutWilaya");
    if (!select) return;

    const previousValue = select.value;

    select.innerHTML =
        '<option value="">' + t("checkout.wilayaPh") + '</option>' +
        WILAYAS.map(function (w) {
            const label = String(w.id).padStart(2, "0") + " — " +
                (state.lang === "ar" ? w.name_ar : w.name_fr) +
                " (" + money(w.delivery_fee) + ")";
            return '<option value="' + w.id + '">' + label + '</option>';
        }).join("");

    if (previousValue) select.value = previousValue;
}

function initWilayaSelect() {
    renderWilayaOptions();

    const select = document.getElementById("checkoutWilaya");
    if (!select) return;

    select.addEventListener("change", function () {
        selectedWilaya = select.value ? parseInt(select.value, 10) : null;
        renderSummary();
    });
}


/* =====================================================
   CART LOGIC
===================================================== */

function addToCart(productId, size, qty, logoType, customText) {
    logoType = logoType === "custom" ? "custom" : "default";
    customText = logoType === "custom" ? (customText || "").trim() : "";

    const existing = state.cart.find(function (item) {
        return item.productId === productId &&
            item.size === size &&
            item.logoType === logoType &&
            item.customText === customText;
    });

    if (existing) {
        existing.qty += qty;
    } else {
        state.cart.push({
            productId: productId,
            size: size,
            qty: qty,
            logoType: logoType,
            customText: customText
        });
    }

    saveCart();
    updateCartCount();
    renderCart();

    const product = getProduct(productId);
    showToast("✓ " + product.name[state.lang] + " " + t("toast.added"));
}

function removeFromCart(index) {
    state.cart.splice(index, 1);
    saveCart();
    updateCartCount();
    renderCart();
}

function changeQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;

    item.qty += delta;

    if (item.qty <= 0) {
        removeFromCart(index);
    } else {
        saveCart();
        updateCartCount();
        renderCart();
    }
}

function updateCartCount() {
    const el = document.getElementById("cartCount");
    if (el) el.textContent = cartTotalItems();
}


/* =====================================================
   CART TOTALS (bundle 2+1, promo, delivery)
===================================================== */

let appliedPromo = null;
let selectedWilaya = null; // wilaya id chosen by the customer

function computeTotals() {
    const lineItems = state.cart.map(function (item) {
        const product = getProduct(item.productId);
        const fee = item.logoType === "custom" ? PERSONALIZATION_FEE : 0;
        return {
            unitPrice: product.price + fee,
            qty: item.qty
        };
    });

    const subtotal = lineItems.reduce(function (sum, li) {
        return sum + li.unitPrice * li.qty;
    }, 0);

    /* BUNDLE: every group of 3 units → cheapest unit free */
    const unitPrices = [];
    lineItems.forEach(function (li) {
        for (let i = 0; i < li.qty; i++) unitPrices.push(li.unitPrice);
    });
    unitPrices.sort(function (a, b) { return a - b; });

    const freeUnits = Math.floor(unitPrices.length / 3);
    let bundleDiscount = 0;
    for (let i = 0; i < freeUnits; i++) {
        bundleDiscount += unitPrices[i];
    }

    /* PROMO */
    let promoDiscount = 0;
    if (appliedPromo) {
        if (appliedPromo.type === "percent") {
            promoDiscount = Math.round((subtotal - bundleDiscount) * (appliedPromo.value / 100));
        } else {
            promoDiscount = appliedPromo.value;
        }
    }

    const afterDiscounts = Math.max(0, subtotal - bundleDiscount - promoDiscount);

    const delivery = state.cart.length === 0
        ? 0
        : (afterDiscounts >= FREE_DELIVERY_THRESHOLD
            ? 0
            : getWilayaFee(selectedWilaya));

    const total = afterDiscounts + delivery;

    return { subtotal: subtotal, bundleDiscount: bundleDiscount, promoDiscount: promoDiscount, delivery: delivery, total: total };
}


/* =====================================================
   CART RENDER
===================================================== */

function renderCart() {
    const itemsWrap = document.getElementById("cartItems");
    const emptyState = document.getElementById("emptyCart");
    const summaryCard = document.getElementById("summaryCard");
    const checkoutForm = document.getElementById("checkoutForm");

    if (!itemsWrap) return;

    itemsWrap.innerHTML = "";

    if (state.cart.length === 0) {
        if (emptyState) emptyState.style.display = "";
        if (summaryCard) summaryCard.style.display = "none";
        if (checkoutForm) checkoutForm.style.display = "none";
        renderSummary();
        return;
    }

    if (emptyState) emptyState.style.display = "none";
    if (summaryCard) summaryCard.style.display = "";
    if (checkoutForm) checkoutForm.style.display = "";

    state.cart.forEach(function (item, index) {
        const product = getProduct(item.productId);
        if (!product) return;

        const fee = item.logoType === "custom" ? PERSONALIZATION_FEE : 0;
        const unitPrice = product.price + fee;

        const logoLine = item.logoType === "custom"
            ? '<div class="meta logo-meta">🧵 ' + t("cart.logoCustom") + ' — "' + escapeHtml(item.customText) + '"</div>'
            : '<div class="meta logo-meta">' + t("cart.logoDefault") + '</div>';

        const row = document.createElement("div");
        row.className = "cart-item";
        /* Reserved for the DB primary key of this order line once
           carts persist server-side, e.g. data-id="<?php echo $row['id']; ?>" */
        row.dataset.id = product.id;

        row.innerHTML =
            '<div class="thumb media-frame"><img class="real-photo" src="' + escapeHtml(resolveImg(product.img)) + '" alt="' + escapeHtml(product.name[state.lang]) + '"></div>' +
            '<div>' +
                '<h4>' + escapeHtml(product.name[state.lang]) + '</h4>' +
                '<div class="meta">' + t("modal.sizeLabel") + ': ' + item.size + '</div>' +
                logoLine +
                '<div class="meta">' + money(unitPrice) + '</div>' +
            '</div>' +
            '<div class="right">' +
                '<button type="button" class="remove" data-index="' + index + '">✕</button>' +
                '<div class="qty-control">' +
                    '<button type="button" class="qty-minus" data-index="' + index + '">−</button>' +
                    '<span>' + item.qty + '</span>' +
                    '<button type="button" class="qty-plus" data-index="' + index + '">+</button>' +
                '</div>' +
            '</div>';

        itemsWrap.appendChild(row);
    });

    itemsWrap.querySelectorAll(".remove").forEach(function (btn) {
        btn.addEventListener("click", function () {
            removeFromCart(parseInt(btn.dataset.index, 10));
        });
    });

    itemsWrap.querySelectorAll(".qty-minus").forEach(function (btn) {
        btn.addEventListener("click", function () {
            changeQty(parseInt(btn.dataset.index, 10), -1);
        });
    });

    itemsWrap.querySelectorAll(".qty-plus").forEach(function (btn) {
        btn.addEventListener("click", function () {
            changeQty(parseInt(btn.dataset.index, 10), 1);
        });
    });

    renderSummary();
}

function renderSummary() {
    const totals = computeTotals();

    const subtotalEl = document.getElementById("sumSubtotal");
    const deliveryEl = document.getElementById("sumDelivery");
    const totalEl = document.getElementById("sumTotal");
    const bundleRow = document.getElementById("bundleDiscountRow");
    const bundleEl = document.getElementById("sumBundleDiscount");
    const discountRow = document.getElementById("discountRow");
    const discountEl = document.getElementById("sumDiscount");

    if (subtotalEl) subtotalEl.textContent = money(totals.subtotal);
    if (deliveryEl) deliveryEl.textContent = totals.delivery === 0 ? t("delivery.c2t") : money(totals.delivery);
    if (totalEl) totalEl.textContent = money(totals.total);

    if (bundleRow) {
        bundleRow.style.display = totals.bundleDiscount > 0 ? "" : "none";
        if (bundleEl) bundleEl.textContent = "-" + money(totals.bundleDiscount);
    }

    if (discountRow) {
        discountRow.style.display = totals.promoDiscount > 0 ? "" : "none";
        if (discountEl) discountEl.textContent = "-" + money(totals.promoDiscount);
    }
}

function initPromo() {
    const btn = document.getElementById("promoBtn");
    const input = document.getElementById("promoInput");
    const msg = document.getElementById("promoMsg");

    if (!btn || !input) return;

    btn.addEventListener("click", function () {
        const code = input.value.trim().toUpperCase();
        const promo = PROMO_CODES[code];

        if (promo) {
            appliedPromo = promo;
            if (msg) {
                msg.textContent = t("toast.promoOk");
                msg.style.color = "var(--green)";
            }
            showToast(t("toast.promoOk"));
        } else {
            appliedPromo = null;
            if (msg) {
                msg.textContent = t("toast.promoBad");
                msg.style.color = "var(--red)";
            }
            showToast(t("toast.promoBad"));
        }

        renderSummary();
    });
}

function nextOrderId() {
    const last = parseInt(localStorage.getItem("medwear-last-order-id") || "0", 10);
    const next = last + 1;
    localStorage.setItem("medwear-last-order-id", String(next));
    return next;
}

function saveOrderLocally(order) {
    try {
        const orders = JSON.parse(localStorage.getItem("medwear-orders") || "[]");
        orders.push(order);
        localStorage.setItem("medwear-orders", JSON.stringify(orders));
    } catch (e) {
        /* storage unavailable — order still gets confirmed to the user */
    }
}

function initCheckout() {
    const btn = document.getElementById("checkoutBtn");
    if (!btn) return;

    btn.addEventListener("click", function () {

        if (state.cart.length === 0) {
            showToast(t("toast.cartEmpty"));
            return;
        }

        const nom = (document.getElementById("checkoutNom") || {}).value || "";
        const prenom = (document.getElementById("checkoutPrenom") || {}).value || "";
        const telephone = (document.getElementById("checkoutTelephone") || {}).value || "";
        const commune = (document.getElementById("checkoutCommune") || {}).value || "";
        const adresse = (document.getElementById("checkoutAdresse") || {}).value || "";

        /* Check customer information */
        if (!nom.trim() || !prenom.trim() || !telephone.trim() || !selectedWilaya) {
            showToast(t("checkout.missing"));

            const form = document.getElementById("checkoutForm");

            if (form && form.reportValidity) {
                form.reportValidity();
            }

            return;
        }

        /* Check phone number */
        if (!/^[0-9+ ]{9,15}$/.test(telephone.trim())) {
            showToast(t("checkout.phoneInvalid"));
            return;
        }

        const totals = computeTotals();

        const wilaya = WILAYAS.find(function (w) {
            return w.id === selectedWilaya;
        });

        const orderId = nextOrderId();

        /* -----------------------------------------
           CREATE PRODUCTS TEXT FOR EMAIL
        ----------------------------------------- */

        const productsText = state.cart.map(function (item) {

            const product = getProduct(item.productId);

            if (!product) return "";

            const logoText = item.logoType === "custom"
                ? " | Personnalisation: " + item.customText
                : "";

            const unitPrice =
                product.price +
                (item.logoType === "custom" ? PERSONALIZATION_FEE : 0);

            return (
                product.name.fr +
                " | Taille: " +
                item.size +
                " | Quantité: " +
                item.qty +
                " | Prix: " +
                money(unitPrice * item.qty) +
                logoText
            );

        }).filter(Boolean).join("\n");


        /* -----------------------------------------
           PROMO
        ----------------------------------------- */

        const promoCode =
            appliedPromo
                ? ((document.getElementById("promoInput") || {}).value || "Appliquée")
                : "Aucune";


        /* -----------------------------------------
           ADDRESS
        ----------------------------------------- */

        const fullAddress =
            "Wilaya: " +
            (wilaya ? wilaya.name_fr : "") +
            "\nCommune: " +
            (commune.trim() || "Non précisée") +
            "\nAdresse: " +
            (adresse.trim() || "Non précisée");


        /* -----------------------------------------
           DATA SENT TO EMAILJS
        ----------------------------------------- */

        const orderData = {

            customer_name:
                nom.trim() + " " + prenom.trim(),

            phone:
                telephone.trim(),

            address:
                fullAddress,

            products:
                productsText,

            delivery:
                money(totals.delivery),

            promo:
                promoCode +
                " | Remise: " +
                money(totals.promoDiscount),

            total:
                money(totals.total)

        };


        /* -----------------------------------------
           PREVENT DOUBLE CLICK
        ----------------------------------------- */

        btn.disabled = true;
        const oldButtonText = btn.textContent;
        btn.textContent = "Envoi...";


        /* -----------------------------------------
           SEND ORDER WITH EMAILJS
        ----------------------------------------- */

        emailjs.send(
            "service_e1lccm2",
            "template_3opuutj",
            orderData
        )

        .then(function (response) {

            console.log(
                "EMAIL SENT:",
                response.status,
                response.text
            );


            /* Save order locally AFTER successful email */

            saveOrderLocally({

                id: orderId,

                date:
                    new Date().toISOString(),

                nom:
                    nom.trim(),

                prenom:
                    prenom.trim(),

                telephone:
                    telephone.trim(),

                wilaya:
                    wilaya ? wilaya.name_fr : "",

                commune:
                    commune.trim(),

                adresse:
                    adresse.trim(),

                promoCode:
                    appliedPromo
                        ? ((document.getElementById("promoInput") || {}).value || "")
                        : null,

                items:
                    state.cart,

                totals:
                    totals
            });


            /* Order successful */

            completeOrder(
                "#" +
                orderId +
                " — " +
                t("toast.orderOk")
            );


            btn.disabled = false;
            btn.textContent = oldButtonText;

        })

        .catch(function (error) {

           console.error("EMAILJS ERROR:", e);
console.error("STATUS:", e?.status);
console.error("TEXT:", e?.text);
console.error("FULL ERROR:", JSON.stringify(e, null, 2));

            showToast(
                "❌ Impossible d'envoyer la commande. Réessayez."
            );

            btn.disabled = false;
            btn.textContent = oldButtonText;

        });

    });
}
function completeOrder(message) {
    showToast(message);

    state.cart = [];
    appliedPromo = null;
    selectedWilaya = null;
    saveCart();
    updateCartCount();

    const form = document.getElementById("checkoutForm");
    if (form) form.reset();

    const wilayaSelect = document.getElementById("checkoutWilaya");
    if (wilayaSelect) wilayaSelect.value = "";

    const promoInput = document.getElementById("promoInput");
    if (promoInput) promoInput.value = "";

    const promoMsg = document.getElementById("promoMsg");
    if (promoMsg) promoMsg.textContent = "";

    renderCart();
}

function initCartButtonToast() {
    const cartBtn = document.querySelector(".cart-button");
    if (!cartBtn) return;
}


/* =====================================================
   CONTACT FORM
===================================================== */

function initContactForm() {
    const form = document.getElementById("contactForm");
    const note = document.getElementById("formNote");

    if (!form) return;

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        if (note) {
            note.classList.add("show");
        }

        showToast(t("toast.orderOk"));

        form.reset();

        setTimeout(function () {
            if (note) note.classList.remove("show");
        }, 3500);
    });
}


/* =====================================================
   REVEAL ANIMATIONS
===================================================== */

function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add("in");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    items.forEach(function (item) {
        observer.observe(item);
    });
}


/* =====================================================
   RENDER ALL
===================================================== */

function renderAll() {
    renderProducts();
    renderCart();
    updateCartCount();
    renderWilayaOptions();
}


/* =====================================================
   INIT
===================================================== */

function init() {
    initTheme();
    initLangSwitch();
    initNav();
    initModal();
    initWilayaSelect();
    initPromo();
    initCheckout();
    initContactForm();
    initReveal();

    applyI18n();

    /* Products load asynchronously so the eventual PHP/JSON
       endpoint (see loadProducts()) is a drop-in swap. Everything
       else renders immediately; renderProducts() re-runs once the
       catalogue is ready. */
    loadProducts()
        .then(function (products) {
            PRODUCTS = products;
            renderAll();
        })
        .catch(function (error) {
            console.error("PRODUCTS LOAD ERROR:", error);
            PRODUCTS = PRODUCTS_FALLBACK;
            renderAll();
        });

    console.log("MED WEAR website loaded successfully.");
}

document.addEventListener("DOMContentLoaded", init);

})();