// Documentação OpenAPI 3 da API. Aparece em http://localhost:3000/api-docs (Swagger UI).
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ 'application/json': { schema } });
const obj = (properties, required) => ({ type: 'object', properties, ...(required ? { required } : {}) });
const str = (example) => ({ type: 'string', ...(example !== undefined ? { example } : {}) });
const num = (example) => ({ type: 'number', ...(example !== undefined ? { example } : {}) });
const int = (example) => ({ type: 'integer', ...(example !== undefined ? { example } : {}) });
const bool = (example) => ({ type: 'boolean', ...(example !== undefined ? { example } : {}) });

const auth = [{ bearerAuth: [] }];
const idParam = (name = 'id') => ({ name, in: 'path', required: true, schema: str('64f1c0a2b3d4e5f601234567') });
const q = (name, description, schema = str()) => ({ name, in: 'query', description, schema });
const pageParams = [q('page', 'Página', int(1)), q('limit', 'Itens por página (máx. 50)', int(12))];

const ok = (description = 'Sucesso', schema) => ({ description, ...(schema ? { content: json(schema) } : {}) });
const errors = {
  400: { description: 'Requisição inválida', content: json(ref('Error')) },
  401: { description: 'Não autenticado', content: json(ref('Error')) },
  403: { description: 'Sem permissão (exige administrador)', content: json(ref('Error')) },
  404: { description: 'Não encontrado', content: json(ref('Error')) },
  422: { description: 'Dados inválidos', content: json(ref('ValidationError')) },
};
const res = (code, description, schema) => ({ [code]: ok(description, schema), ...errors });
const body = (schema) => ({ required: true, content: json(schema) });

const paginated = (item) => obj({ data: { type: 'array', items: item }, pagination: ref('Pagination') });

const address = obj(
  {
    street: str('Rua das Flores'), number: str('100'), complement: str('Apto 12'),
    neighborhood: str('Centro'), city: str('São Paulo'), state: str('SP'), zipCode: str('01001-000'),
  },
  ['street', 'number', 'neighborhood', 'city', 'state', 'zipCode']
);

const productInput = obj(
  {
    name: str('Sérum Facial Vitamina C'),
    description: str('Sérum antioxidante que uniformiza o tom da pele'),
    brand: str('VENUS BEAUTY'),
    category: str('64f1c0a2b3d4e5f601234567'),
    price: num(129.9), promotionalPrice: num(99.9), stock: int(30),
    images: { type: 'array', items: str('assets/produtos/serum.jpg') },
    featured: bool(true), active: bool(true),
  },
  ['name', 'description', 'category', 'price']
);

const couponInput = obj(
  {
    code: str('VENUS10'), description: str('10% na primeira compra'),
    discountType: { type: 'string', enum: ['percentage', 'fixed'] }, value: num(10),
    minOrderValue: num(100), maxDiscount: num(50), expiresAt: str('2026-12-31'), usageLimit: int(200), active: bool(true),
  },
  ['code', 'discountType', 'value']
);

const schemas = {
  Error: obj({ message: str('Mensagem de erro') }),
  ValidationError: obj({
    message: str('Dados inválidos'),
    errors: { type: 'array', items: obj({ field: str('email'), message: str('E-mail inválido') }) },
  }),
  Pagination: obj({ total: int(40), page: int(1), limit: int(12), totalPages: int(4) }),
  AuthResponse: obj({
    token: str('eyJhbGciOiJIUzI1NiIs...'),
    user: obj({ _id: str(), name: str('Maria Silva'), email: str('maria@email.com'), role: { type: 'string', enum: ['customer', 'admin'] } }),
  }),
  Address: address,
  Category: obj({ _id: str(), name: str('Skincare'), slug: str('skincare'), description: str(), image: str(), active: bool(true) }),
  Product: obj({
    _id: str(), name: str('Sérum Facial Vitamina C'), slug: str('serum-facial-vitamina-c-123456'), description: str(),
    brand: str('VENUS BEAUTY'), category: ref('Category'), price: num(129.9), promotionalPrice: num(99.9), finalPrice: num(99.9),
    images: { type: 'array', items: str() }, stock: int(30), featured: bool(), active: bool(),
    inStock: bool(true), discountPercent: int(23),
  }),
  ProductInput: productInput,
  Cart: obj({
    items: {
      type: 'array',
      items: obj({
        product: obj({ _id: str(), name: str(), image: str(), price: num(), finalPrice: num(), stock: int() }),
        quantity: int(2), unitPrice: num(99.9), subtotal: num(199.8), available: bool(true),
      }),
    },
    itemsCount: int(2), subtotal: num(199.8), discount: num(0), shippingCost: num(0), total: num(199.8),
    coupon: obj({ code: str('VENUS10') }), warnings: { type: 'array', items: str() },
  }),
  Order: obj({
    _id: str(), orderNumber: str('VB2612094821'),
    items: { type: 'array', items: obj({ name: str(), price: num(), quantity: int(), subtotal: num() }) },
    subtotal: num(), discount: num(), shippingCost: num(), total: num(),
    paymentMethod: { type: 'string', enum: ['pix', 'cartao_credito', 'boleto'] },
    status: { type: 'string', enum: ['pendente', 'pago', 'enviado', 'entregue', 'cancelado'] },
    shippingAddress: address,
    statusHistory: { type: 'array', items: obj({ status: str(), note: str(), date: str() }) },
  }),
  Coupon: couponInput,
  Feedback: obj({
    _id: str(), name: str(), email: str(), type: str('sugestao'), rating: int(5), message: str('Adorei a loja!'), read: bool(false),
  }),
};

const paths = {
  // ---------- Autenticação ----------
  '/auth/register': {
    post: {
      tags: ['Autenticação'], summary: 'Cadastro de cliente',
      requestBody: body(obj({ name: str('Maria Silva'), email: str('maria@email.com'), password: str('senha123'), confirmPassword: str('senha123') }, ['name', 'email', 'password', 'confirmPassword'])),
      responses: res(201, 'Cliente criado. Retorna o token', ref('AuthResponse')),
    },
  },
  '/auth/login': {
    post: {
      tags: ['Autenticação'], summary: 'Login do cliente',
      requestBody: body(obj({ email: str('maria@email.com'), password: str('senha123') }, ['email', 'password'])),
      responses: res(200, 'Login realizado. Copie o token e use em "Authorize"', ref('AuthResponse')),
    },
  },
  '/auth/admin/login': {
    post: {
      tags: ['Autenticação'], summary: 'Login do painel administrativo (só admin)',
      requestBody: body(obj({ email: str('admin@venusbeauty.com'), password: str('Admin@123') }, ['email', 'password'])),
      responses: res(200, 'Login de administrador', ref('AuthResponse')),
    },
  },
  '/auth/me': { get: { tags: ['Autenticação'], summary: 'Usuário do token', security: auth, responses: res(200, 'Usuário logado') } },

  // ---------- Perfil ----------
  '/users/me': {
    get: { tags: ['Perfil'], summary: 'Ver meu perfil', security: auth, responses: res(200, 'Perfil') },
    put: {
      tags: ['Perfil'], summary: 'Editar nome, telefone e endereço', security: auth,
      requestBody: body(obj({ name: str('Maria Silva'), phone: str('11999999999'), address })),
      responses: res(200, 'Perfil atualizado'),
    },
  },
  '/users/me/password': {
    patch: {
      tags: ['Perfil'], summary: 'Trocar senha', security: auth,
      requestBody: body(obj({ currentPassword: str('senha123'), newPassword: str('novaSenha456'), confirmPassword: str('novaSenha456') }, ['currentPassword', 'newPassword', 'confirmPassword'])),
      responses: res(200, 'Senha alterada'),
    },
  },

  // ---------- Catálogo ----------
  '/products': {
    get: {
      tags: ['Catálogo'], summary: 'Listar produtos (busca, filtros, ordenação)',
      parameters: [
        q('search', 'Busca por nome, marca ou descrição', str('serum')),
        q('category', 'Id ou slug da categoria', str('skincare')),
        q('brand', 'Marca'), q('minPrice', 'Preço mínimo', num(50)), q('maxPrice', 'Preço máximo', num(200)),
        q('featured', 'Só destaques', bool(true)),
        q('sort', 'Ordenação', { type: 'string', enum: ['newest', 'price_asc', 'price_desc', 'bestsellers', 'name'] }),
        ...pageParams,
      ],
      responses: res(200, 'Lista paginada', paginated(ref('Product'))),
    },
  },
  '/products/brands': { get: { tags: ['Catálogo'], summary: 'Marcas disponíveis', responses: res(200, 'Lista de marcas') } },
  '/products/{idOrSlug}': {
    get: { tags: ['Catálogo'], summary: 'Detalhes do produto', parameters: [idParam('idOrSlug')], responses: res(200, 'Produto', ref('Product')) },
  },
  '/categories': { get: { tags: ['Catálogo'], summary: 'Categorias ativas', responses: res(200, 'Lista', { type: 'array', items: ref('Category') }) } },
  '/categories/{idOrSlug}': {
    get: { tags: ['Catálogo'], summary: 'Uma categoria', parameters: [idParam('idOrSlug')], responses: res(200, 'Categoria', ref('Category')) },
  },

  // ---------- Carrinho ----------
  '/cart': {
    get: { tags: ['Carrinho'], summary: 'Ver carrinho (subtotal, frete e total)', security: auth, responses: res(200, 'Carrinho', ref('Cart')) },
    delete: { tags: ['Carrinho'], summary: 'Esvaziar carrinho', security: auth, responses: res(200, 'Carrinho vazio', ref('Cart')) },
  },
  '/cart/items': {
    post: {
      tags: ['Carrinho'], summary: 'Adicionar produto', security: auth,
      requestBody: body(obj({ productId: str('64f1c0a2b3d4e5f601234567'), quantity: int(1) }, ['productId'])),
      responses: res(201, 'Carrinho atualizado', ref('Cart')),
    },
  },
  '/cart/items/{productId}': {
    patch: {
      tags: ['Carrinho'], summary: 'Alterar quantidade', security: auth, parameters: [idParam('productId')],
      requestBody: body(obj({ quantity: int(3) }, ['quantity'])), responses: res(200, 'Carrinho atualizado', ref('Cart')),
    },
    delete: { tags: ['Carrinho'], summary: 'Remover produto', security: auth, parameters: [idParam('productId')], responses: res(200, 'Carrinho atualizado', ref('Cart')) },
  },

  // ---------- Favoritos ----------
  '/favorites': { get: { tags: ['Favoritos'], summary: 'Meus favoritos', security: auth, responses: res(200, 'Produtos favoritos') } },
  '/favorites/ids': { get: { tags: ['Favoritos'], summary: 'Só os ids dos favoritos', security: auth, responses: res(200, 'Lista de ids') } },
  '/favorites/{productId}': {
    post: { tags: ['Favoritos'], summary: 'Favoritar', security: auth, parameters: [idParam('productId')], responses: res(201, 'Adicionado') },
    delete: { tags: ['Favoritos'], summary: 'Desfavoritar', security: auth, parameters: [idParam('productId')], responses: res(200, 'Removido') },
  },

  // ---------- Cupons e pedidos ----------
  '/coupons/validate': {
    post: {
      tags: ['Pedidos'], summary: 'Aplicar cupom ao carrinho (prévia)', security: auth,
      requestBody: body(obj({ code: str('VENUS10') }, ['code'])), responses: res(200, 'Carrinho com desconto', ref('Cart')),
    },
  },
  '/orders': {
    post: {
      tags: ['Pedidos'], summary: 'Finalizar compra (usa o carrinho)', security: auth,
      requestBody: body(obj({ paymentMethod: { type: 'string', enum: ['pix', 'cartao_credito', 'boleto'] }, couponCode: str('VENUS10'), shippingAddress: address }, ['paymentMethod', 'shippingAddress'])),
      responses: res(201, 'Pedido criado', ref('Order')),
    },
    get: { tags: ['Pedidos'], summary: 'Meus pedidos', security: auth, parameters: pageParams, responses: res(200, 'Lista paginada', paginated(ref('Order'))) },
  },
  '/orders/{id}': { get: { tags: ['Pedidos'], summary: 'Detalhe do meu pedido', security: auth, parameters: [idParam()], responses: res(200, 'Pedido', ref('Order')) } },
  '/orders/{id}/cancel': {
    patch: { tags: ['Pedidos'], summary: 'Cancelar pedido (só pendente)', security: auth, parameters: [idParam()], responses: res(200, 'Pedido cancelado', ref('Order')) },
  },

  // ---------- Feedback ----------
  '/feedbacks': {
    post: {
      tags: ['Feedback'], summary: 'Enviar feedback (login opcional)', security: [{}, ...auth],
      requestBody: body(obj({ name: str('Maria'), email: str('maria@email.com'), type: { type: 'string', enum: ['opiniao', 'sugestao', 'avaliacao', 'reclamacao'] }, rating: int(5), message: str('Adorei a loja!') }, ['message'])),
      responses: res(201, 'Feedback registrado'),
    },
  },

  // ---------- Admin: dashboard ----------
  '/admin/dashboard': { get: { tags: ['Admin · Dashboard'], summary: 'Resumo da loja', security: auth, responses: res(200, 'Indicadores') } },
  '/admin/reports/sales': {
    get: {
      tags: ['Admin · Dashboard'], summary: 'Faturamento por período', security: auth,
      parameters: [q('from', 'Data inicial', str('2026-11-01')), q('to', 'Data final', str('2026-11-30')), q('groupBy', 'Agrupar por', { type: 'string', enum: ['day', 'month'] })],
      responses: res(200, 'Relatório de vendas'),
    },
  },
  '/admin/reports/top-products': {
    get: {
      tags: ['Admin · Dashboard'], summary: 'Produtos mais vendidos', security: auth,
      parameters: [q('from', 'Data inicial', str('2026-11-01')), q('to', 'Data final', str('2026-11-30')), q('limit', 'Quantidade', int(10))],
      responses: res(200, 'Ranking'),
    },
  },

  // ---------- Admin: produtos ----------
  '/admin/products': {
    get: {
      tags: ['Admin · Produtos'], summary: 'Listar produtos (inclui inativos)', security: auth,
      parameters: [q('search', 'Busca'), q('category', 'Categoria'), q('status', 'Status', { type: 'string', enum: ['active', 'inactive'] }), q('lowStock', 'Só estoque baixo', bool(true)), ...pageParams],
      responses: res(200, 'Lista paginada', paginated(ref('Product'))),
    },
    post: { tags: ['Admin · Produtos'], summary: 'Cadastrar produto', security: auth, requestBody: body(ref('ProductInput')), responses: res(201, 'Produto criado', ref('Product')) },
  },
  '/admin/products/{id}': {
    get: { tags: ['Admin · Produtos'], summary: 'Ver produto', security: auth, parameters: [idParam()], responses: res(200, 'Produto', ref('Product')) },
    put: { tags: ['Admin · Produtos'], summary: 'Editar produto', security: auth, parameters: [idParam()], requestBody: body(ref('ProductInput')), responses: res(200, 'Produto atualizado', ref('Product')) },
    delete: { tags: ['Admin · Produtos'], summary: 'Excluir produto', security: auth, parameters: [idParam()], responses: res(204, 'Excluído') },
  },
  '/admin/products/{id}/stock': {
    patch: {
      tags: ['Admin · Produtos'], summary: 'Ajustar estoque', security: auth, parameters: [idParam()],
      requestBody: body(obj({ operation: { type: 'string', enum: ['set', 'add', 'remove'] }, quantity: int(20) }, ['operation', 'quantity'])),
      responses: res(200, 'Novo estoque'),
    },
  },

  // ---------- Admin: categorias ----------
  '/admin/categories': {
    get: { tags: ['Admin · Categorias'], summary: 'Listar (com nº de produtos)', security: auth, responses: res(200, 'Lista') },
    post: { tags: ['Admin · Categorias'], summary: 'Criar categoria', security: auth, requestBody: body(obj({ name: str('Skincare'), description: str(), image: str() }, ['name'])), responses: res(201, 'Criada', ref('Category')) },
  },
  '/admin/categories/{id}': {
    put: { tags: ['Admin · Categorias'], summary: 'Editar categoria', security: auth, parameters: [idParam()], requestBody: body(obj({ name: str('Skincare'), description: str(), active: bool(true) })), responses: res(200, 'Atualizada', ref('Category')) },
    delete: { tags: ['Admin · Categorias'], summary: 'Excluir categoria (sem produtos)', security: auth, parameters: [idParam()], responses: res(204, 'Excluída') },
  },

  // ---------- Admin: pedidos ----------
  '/admin/orders': {
    get: {
      tags: ['Admin · Pedidos'], summary: 'Listar pedidos', security: auth,
      parameters: [q('status', 'Status', { type: 'string', enum: ['pendente', 'pago', 'enviado', 'entregue', 'cancelado'] }), q('search', 'Nº do pedido'), q('from', 'De', str('2026-11-01')), q('to', 'Até', str('2026-11-30')), ...pageParams],
      responses: res(200, 'Lista paginada', paginated(ref('Order'))),
    },
  },
  '/admin/orders/{id}': { get: { tags: ['Admin · Pedidos'], summary: 'Detalhe do pedido', security: auth, parameters: [idParam()], responses: res(200, 'Pedido', ref('Order')) } },
  '/admin/orders/{id}/status': {
    patch: {
      tags: ['Admin · Pedidos'], summary: 'Mudar status (pendente→pago→enviado→entregue)', security: auth, parameters: [idParam()],
      requestBody: body(obj({ status: { type: 'string', enum: ['pendente', 'pago', 'enviado', 'entregue', 'cancelado'] }, note: str('Pagamento confirmado') }, ['status'])),
      responses: res(200, 'Pedido atualizado', ref('Order')),
    },
  },

  // ---------- Admin: clientes ----------
  '/admin/customers': {
    get: { tags: ['Admin · Clientes'], summary: 'Listar clientes', security: auth, parameters: [q('search', 'Nome ou e-mail'), q('active', 'Ativo', bool(true)), ...pageParams], responses: res(200, 'Lista paginada') },
  },
  '/admin/customers/{id}': { get: { tags: ['Admin · Clientes'], summary: 'Cliente + total gasto + pedidos', security: auth, parameters: [idParam()], responses: res(200, 'Cliente') } },
  '/admin/customers/{id}/status': {
    patch: { tags: ['Admin · Clientes'], summary: 'Ativar/desativar cliente', security: auth, parameters: [idParam()], requestBody: body(obj({ active: bool(false) }, ['active'])), responses: res(200, 'Cliente atualizado') },
  },

  // ---------- Admin: cupons ----------
  '/admin/coupons': {
    get: { tags: ['Admin · Cupons'], summary: 'Listar cupons', security: auth, responses: res(200, 'Lista', { type: 'array', items: ref('Coupon') }) },
    post: { tags: ['Admin · Cupons'], summary: 'Criar cupom', security: auth, requestBody: body(ref('Coupon')), responses: res(201, 'Criado', ref('Coupon')) },
  },
  '/admin/coupons/{id}': {
    put: { tags: ['Admin · Cupons'], summary: 'Editar cupom', security: auth, parameters: [idParam()], requestBody: body(ref('Coupon')), responses: res(200, 'Atualizado', ref('Coupon')) },
    delete: { tags: ['Admin · Cupons'], summary: 'Excluir cupom', security: auth, parameters: [idParam()], responses: res(204, 'Excluído') },
  },

  // ---------- Admin: feedbacks ----------
  '/admin/feedbacks': {
    get: { tags: ['Admin · Feedbacks'], summary: 'Listar feedbacks + média das notas', security: auth, parameters: [q('read', 'Lido', bool(false)), q('type', 'Tipo'), ...pageParams], responses: res(200, 'Lista paginada', paginated(ref('Feedback'))) },
  },
  '/admin/feedbacks/{id}/read': {
    patch: { tags: ['Admin · Feedbacks'], summary: 'Marcar como lido', security: auth, parameters: [idParam()], requestBody: body(obj({ read: bool(true) })), responses: res(200, 'Atualizado', ref('Feedback')) },
  },
  '/admin/feedbacks/{id}': { delete: { tags: ['Admin · Feedbacks'], summary: 'Excluir feedback', security: auth, parameters: [idParam()], responses: res(204, 'Excluído') } },
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'VENUS BEAUTY — API',
    version: '1.0.0',
    description:
      'API REST do e-commerce VENUS BEAUTY.\n\n**Como testar:** faça login em `/auth/login` (cliente) ou `/auth/admin/login` (admin), copie o `token` da resposta, clique em **Authorize** e cole o token. As rotas com cadeado passam a funcionar.',
  },
  servers: [{ url: '/api', description: 'Servidor atual' }],
  tags: [...new Set(Object.values(paths).flatMap((p) => Object.values(p).flatMap((op) => op.tags)))].map((name) => ({ name })),
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }, schemas },
  paths,
};
