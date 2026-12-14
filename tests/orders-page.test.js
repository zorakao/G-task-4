const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

describe('Member orders page API compatibility', () => {
  it('reads orders from the paginated data envelope', async () => {
    const orders = [{ id: 'mine', total_amount: 820, status: 'pending' }];
    const apiFetch = vi.fn().mockResolvedValue({ data: {
      orders, pagination: { page: 1, limit: 10, total: 1, totalPages: 1 }
    }, error: null, message: '成功' });
    let mounted;
    let state;
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/js/pages/orders.js'), 'utf8'), {
      Vue: {
        ref: value => ({ value }),
        onMounted: callback => { mounted = callback; },
        createApp: options => ({ mount: () => { state = options.setup(); } })
      },
      Auth: { requireAuth: () => true }, apiFetch, formatDate: value => value
    });
    await mounted();
    expect(apiFetch).toHaveBeenCalledWith('/api/orders');
    expect(state.orders.value).toEqual(orders);
    expect(state.loading.value).toBe(false);
  });
});
