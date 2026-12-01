import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  IAttributeList,
  IAttributeQuery,
  ICreateAttribute,
  IViewAttribute,
} from '../types/attributeTypes';

const attributeEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getAttributeList: build.query<Response<IAttributeList[]>, IAttributeQuery>({
      query: (query) => ({
        url: '/admin/attributes',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('ATTRIBUTE')],
    }),
    getSingleAttribute: build.query<Response<IViewAttribute>, string | number>({
      query: (id) => ({
        url: `/admin/attributes/${id}`,
      }),
      providesTags: () => [CREATE_TAG('ATTRIBUTE')],
    }),
    createAttribute: build.mutation<Response<string>, ICreateAttribute>({
      query: (body) => ({
        url: '/admin/attributes',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('ATTRIBUTE')],
    }),
    updateAttribute: build.mutation<
      Response<string>,
      { body: ICreateAttribute; id: string | number }
    >({
      query: ({ body, id }) => ({
        url: `/admin/attributes/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('ATTRIBUTE'),
        CREATE_TAG('CATEGORY'),
        CREATE_TAG('PRODUCT'),
      ],
    }),
    deleteAttribute: build.mutation<Response<string>, string | number>({
      query: (id) => ({
        url: `/admin/attributes/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: () => [
        CREATE_TAG('ATTRIBUTE'),
        CREATE_TAG('CATEGORY'),
        CREATE_TAG('PRODUCT'),
      ],
    }),
  }),
});

export const {
  useGetAttributeListQuery,
  useGetSingleAttributeQuery,
  useCreateAttributeMutation,
  useUpdateAttributeMutation,
  useDeleteAttributeMutation,
} = attributeEndpoints;
