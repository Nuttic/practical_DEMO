const [search, setSearch] = useState("");
const [categoryId, setCategoryId] = useState(""); // "" означает «Все категории»
const [sortOrder, setSortOrder] = useState(""); // "price_asc" | "price_desc"

const enrichedProducts = products.map((item) =>
    enrichProduct(item, categories, orders)
);

const visibleProducts = enrichedProducts
    .filter((item) => {
        if (categoryId && String(item.category_id) !== categoryId) {
            return false;
    }
    const query = search.trim().toLowerCase();
        if (!query) {
            return true;
    }
    return (
    item.name.toLowerCase().includes(query) ||
    item.description.toLowerCase().includes(query)
    );
    })
    .sort((a, b) => {
        if (sortOrder === "price_asc") {
            return a.discountedPrice - b.discountedPrice;
    }
        if (sortOrder === "price_desc") {
            return b.discountedPrice - a.discountedPrice;
    }
        return 0;
});
