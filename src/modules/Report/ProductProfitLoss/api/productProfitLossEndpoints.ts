import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  IProductProfitLossItem,
  IProductProfitLossQuery,
  IProductProfitLossSummary,
} from '../types/productProfitLossTypes';

const productProfitLossEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getProductProfitLoss: build.query<
      Response<IProductProfitLossItem[]> & { summary?: IProductProfitLossSummary },
      IProductProfitLossQuery | void
    >({
      query: (params) => ({
        url: '/report/product-profit-loss',
        params: params || {},
      }),
      providesTags: () => [
        CREATE_TAG('PRODUCT_PROFIT_LOSS_REPORT'),
        CREATE_TAG('INVOICE'),
        CREATE_TAG('INVOICE_RETURN'),
      ],
    }),
  }),
});

export const { useGetProductProfitLossQuery } = productProfitLossEndpoints;
