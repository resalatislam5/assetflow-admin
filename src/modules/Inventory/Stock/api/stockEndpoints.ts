import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  IAdjustStockPayload,
  IBulkStocktakePayload,
  IBulkStocktakeResult,
  ICreateOpeningStockPayload,
  IInventorySummary,
  ISetSafetyStockPayload,
  IStock,
  IStockBatch,
  IStockBatchQuery,
  IStockLog,
  IStockQuery,
  IStockSerial,
} from '../types/stockTypes';

const stockEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getStockList: build.query<Response<IStock[]>, IStockQuery>({
      query: (query) => ({
        url: 'admin/stocks',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('STOCK')],
    }),

    getSingleStock: build.query<Response<IStock>, string | number>({
      query: (id) => ({
        url: `admin/stocks/${id}`,
      }),
      providesTags: () => [CREATE_TAG('STOCK')],
    }),

    getStockLogs: build.query<Response<IStockLog[]>, string | number>({
      query: (id) => ({
        url: `admin/stocks/${id}/logs`,
      }),
      providesTags: () => [CREATE_TAG('STOCK')],
    }),

    getStockSerials: build.query<
      Response<IStockSerial[]>,
      { id: string | number; status?: string }
    >({
      query: ({ id, status }) => ({
        url: `admin/stocks/${id}/serials`,
        params: status ? { status } : undefined,
      }),
      providesTags: () => [CREATE_TAG('STOCK')],
    }),

    getStockBatches: build.query<Response<IStockBatch[]>, IStockBatchQuery>({
      query: (query) => ({
        url: 'admin/stocks/batches',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('STOCK')],
    }),

    getInventorySummary: build.query<Response<IInventorySummary>, void>({
      query: () => ({
        url: 'admin/stocks/summary',
      }),
      providesTags: () => [CREATE_TAG('STOCK')],
    }),

    adjustStock: build.mutation<
      Response<{ stock_id: number; previous_quantity: number; new_quantity: number }>,
      IAdjustStockPayload
    >({
      query: (body) => ({
        url: 'admin/stocks/adjust',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('STOCK'),
        CREATE_TAG('STOCK_REPORT'),
        CREATE_TAG('WAREHOUSE'),
      ],
    }),

    setSafetyStock: build.mutation<
      Response<{ stock_id: number; safety_stock: number }>,
      ISetSafetyStockPayload
    >({
      query: (body) => ({
        url: 'admin/stocks/safety-stock',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('STOCK'),
        CREATE_TAG('STOCK_REPORT'),
        CREATE_TAG('WAREHOUSE'),
      ],
    }),

    createOpeningStock: build.mutation<
      Response<Array<{ id: number; batch_number: string; product_id: number; quantity: number }>>,
      ICreateOpeningStockPayload
    >({
      query: (body) => ({
        url: 'admin/stocks/opening-stock',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('STOCK'),
        CREATE_TAG('STOCK_REPORT'),
        CREATE_TAG('WAREHOUSE'),
        CREATE_TAG('PRODUCT'),
      ],
    }),

    bulkStocktake: build.mutation<
      Response<IBulkStocktakeResult>,
      IBulkStocktakePayload
    >({
      query: (body) => ({
        url: 'admin/stocks/stocktake',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('STOCK'),
        CREATE_TAG('STOCK_REPORT'),
        CREATE_TAG('WAREHOUSE'),
      ],
    }),
  }),
});

export const {
  useGetStockListQuery,
  useGetSingleStockQuery,
  useGetStockLogsQuery,
  useGetStockSerialsQuery,
  useGetStockBatchesQuery,
  useGetInventorySummaryQuery,
  useAdjustStockMutation,
  useSetSafetyStockMutation,
  useCreateOpeningStockMutation,
  useBulkStocktakeMutation,
} = stockEndpoints;
