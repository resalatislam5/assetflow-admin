import {
  Col,
  Form,
  Row,
  Switch,
  Typography,
  theme,
} from 'antd';
import type { UploadFile } from 'antd/es/upload';
import type { CSSProperties } from 'react';
import { useEffect } from 'react';
import FromSubmit from '../../../common/Button/FromSubmit';
import {
  FormFileUpload,
  FormInputNumber,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../common/Form/FormIInput';
import useCheckPermission from '../../../common/hooks/useCheckPermission';
import { toUploadFileList } from '../../../common/utils/toUploadFileList ';
import {
  useGetAppConfigListQuery,
  useUpdateAppConfigMutation,
} from '../api/appConfigEndpoints';
import type { ICreateAppConfig } from '../types/appConfigTypes';

const { Text, Title } = Typography;

const RECEIPT_PAPER_OPTIONS = [
  { label: '80mm Thermal', value: '80MM' },
  { label: '58mm Thermal', value: '58MM' },
  { label: 'A4 Standard', value: 'A4' },
];

const DATE_FORMAT_OPTIONS = [
  { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD' },
  { label: 'DD/MM/YYYY', value: 'DD/MM/YYYY' },
  { label: 'MM/DD/YYYY', value: 'MM/DD/YYYY' },
  { label: 'DD-MM-YYYY', value: 'DD-MM-YYYY' },
  { label: 'DD MMM YYYY', value: 'DD MMM YYYY' },
];

const TIMEZONE_OPTIONS = [
  { label: 'Asia/Dhaka (UTC+6)', value: 'Asia/Dhaka' },
  { label: 'UTC (UTC+0)', value: 'UTC' },
  { label: 'Asia/Kolkata (UTC+5:30)', value: 'Asia/Kolkata' },
  { label: 'Asia/Dubai (UTC+4)', value: 'Asia/Dubai' },
  { label: 'Asia/Singapore (UTC+8)', value: 'Asia/Singapore' },
  { label: 'Europe/London (UTC+0/+1)', value: 'Europe/London' },
  { label: 'America/New_York (UTC-5/-4)', value: 'America/New_York' },
];

const FISCAL_MONTH_OPTIONS = [
  { label: 'January', value: 1 },
  { label: 'February', value: 2 },
  { label: 'March', value: 3 },
  { label: 'April', value: 4 },
  { label: 'May', value: 5 },
  { label: 'June', value: 6 },
  { label: 'July', value: 7 },
  { label: 'August', value: 8 },
  { label: 'September', value: 9 },
  { label: 'October', value: 10 },
  { label: 'November', value: 11 },
  { label: 'December', value: 12 },
];

const NULLABLE_TEXT_KEYS: ReadonlyArray<keyof ICreateAppConfig> = [
  'phone',
  'email',
  'address',
  'invoice_footer_text',
  'tax_registration_no',
];

const appendUploadField = (
  formData: FormData,
  key: 'logo' | 'favicon',
  value: ICreateAppConfig['logo'],
) => {
  if (!Array.isArray(value)) return;
  if (value.length === 0) {
    formData.append(key, '');
    return;
  }
  const first = value[0] as UploadFile;
  if (first.originFileObj) {
    formData.append(key, first.originFileObj);
  }
};

const AppConfigList = () => {
  const {
    token: { colorBgContainer, colorBorderSecondary },
  } = theme.useToken();

  const { can_update } = useCheckPermission('APP_CONFIG');

  const sectionTitle = (label: string) => (
    <Text
      type='secondary'
      style={{
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        display: 'block',
        marginBottom: 14,
      }}
    >
      {label}
    </Text>
  );

  const cardStyle: CSSProperties = {
    background: colorBgContainer,
    border: `1px solid ${colorBorderSecondary}`,
    borderRadius: 12,
    padding: '20px 24px',
    marginBottom: 20,
    transition: 'background 0.3s ease, border-color 0.3s ease',
  };

  const { data, isLoading } = useGetAppConfigListQuery();
  const [updateAppConfig, { isLoading: updating }] =
    useUpdateAppConfigMutation();

  const [form] = Form.useForm<ICreateAppConfig>();

  const onFinish = (values: ICreateAppConfig) => {
    const formData = new FormData();

    (Object.keys(values) as Array<keyof ICreateAppConfig>).forEach((key) => {
      if (key === 'logo' || key === 'favicon') {
        return;
      }

      const value = values[key];
      if (NULLABLE_TEXT_KEYS.includes(key)) {
        formData.append(key, value === undefined || value === null ? '' : String(value));
        return;
      }

      if (value !== undefined && value !== null && value !== '') {
        formData.append(key, String(value));
      }
    });

    appendUploadField(formData, 'logo', values.logo);
    appendUploadField(formData, 'favicon', values.favicon);

    updateAppConfig(formData);
  };

  useEffect(() => {
    if (data?.data) {
      const c = data.data;
      form.setFieldsValue({
        company_name: c.company_name || 'AssetFlow',
        phone: c.phone ?? '',
        email: c.email ?? '',
        address: c.address ?? '',
        currency: c.currency || 'BDT',
        currency_symbol: c.currency_symbol || '৳',
        default_locale: c.default_locale || 'en-US',
        safety_stock: c.safety_stock ?? 5,
        invoice_footer_text: c.invoice_footer_text ?? '',
        tax_registration_no: c.tax_registration_no ?? '',
        default_tax_rate: c.default_tax_rate ?? 0,
        tax_inclusive: c.tax_inclusive ?? false,
        receipt_paper_size: c.receipt_paper_size || '80MM',
        auto_print_receipt: c.auto_print_receipt ?? false,
        show_logo_on_receipt: c.show_logo_on_receipt ?? true,
        allow_negative_stock: c.allow_negative_stock ?? false,
        require_open_cash_drawer: c.require_open_cash_drawer ?? false,
        blind_cash_drawer_close: c.blind_cash_drawer_close ?? false,
        fiscal_year_start_month: c.fiscal_year_start_month ?? 7,
        date_format: c.date_format || 'YYYY-MM-DD',
        timezone: c.timezone || 'Asia/Dhaka',
        logo: toUploadFileList(c.logo ?? undefined),
        favicon: toUploadFileList(c.favicon ?? undefined),
      });
    }
  }, [data?.data, form]);

  return (
    <div style={{ padding: '24px 28px', maxWidth: 980 }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>
          System & Enterprise Configuration
        </Title>
        <Text type='secondary' style={{ fontSize: 13 }}>
          Manage your organization profile, localization, tax & POS receipt settings, stock policies, and branding.
        </Text>
      </div>

      <Form
        form={form}
        layout='vertical'
        onFinish={onFinish}
        disabled={isLoading || !can_update}
      >
        <div style={{ marginBottom: 20 }}>
          {sectionTitle('Company & Organization')}
          <div style={cardStyle}>
            <Row gutter={[16, 8]}>
              <FormInputText
                name='company_name'
                label='Company Name'
                placeholder='AssetFlow Ltd.'
                required
                rules={[{ max: 150, message: 'Maximum 150 characters allowed' }]}
                lg={12}
              />
              <FormInputText
                name='email'
                label='Support / Corporate Email'
                placeholder='info@assetflow.com'
                rules={[
                  { type: 'email', message: 'Please enter a valid email address' },
                  { max: 255, message: 'Maximum 255 characters allowed' },
                ]}
                lg={12}
              />
              <FormInputText
                name='phone'
                label='Corporate Phone'
                placeholder='+880 1700 000000'
                rules={[{ max: 50, message: 'Maximum 50 characters allowed' }]}
                lg={12}
              />
              <FormInputText
                name='address'
                label='Head Office Address'
                placeholder='House 12, Road 5, Dhanmondi, Dhaka'
                lg={12}
              />
            </Row>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          {sectionTitle('Currency & Localization')}
          <div style={cardStyle}>
            <Row gutter={[16, 8]}>
              <FormInputText
                name='currency'
                label='Currency Code'
                placeholder='BDT'
                rules={[{ max: 10, message: 'Maximum 10 characters allowed' }]}
                lg={8}
              />
              <FormInputText
                name='currency_symbol'
                label='Currency Symbol'
                placeholder='৳'
                rules={[{ max: 10, message: 'Maximum 10 characters allowed' }]}
                lg={8}
              />
              <FormInputText
                name='default_locale'
                label='Default Locale'
                placeholder='en-US'
                rules={[{ max: 20, message: 'Maximum 20 characters allowed' }]}
                lg={8}
              />
              <FormInputSelect
                name='date_format'
                label='Date Format'
                options={DATE_FORMAT_OPTIONS}
                allowClear={false}
                lg={8}
              />
              <FormInputSelect
                name='timezone'
                label='Timezone'
                options={TIMEZONE_OPTIONS}
                showSearch
                optionFilterProp='label'
                allowClear={false}
                lg={8}
              />
              <FormInputSelect
                name='fiscal_year_start_month'
                label='Fiscal Year Start Month'
                options={FISCAL_MONTH_OPTIONS}
                allowClear={false}
                lg={8}
              />
            </Row>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          {sectionTitle('Tax & POS Receipt Settings')}
          <div style={cardStyle}>
            <Row gutter={[16, 8]}>
              <FormInputText
                name='tax_registration_no'
                label='Tax / VAT / BIN Registration No'
                placeholder='BIN-000123456-0101'
                rules={[{ max: 100, message: 'Maximum 100 characters allowed' }]}
                lg={8}
              />
              <FormInputNumber
                name='default_tax_rate'
                label='Default Tax / VAT Rate (%)'
                placeholder='0'
                min={0}
                max={100}
                precision={2}
                lg={8}
              />
              <FormInputSelect
                name='receipt_paper_size'
                label='POS Receipt Paper Size'
                options={RECEIPT_PAPER_OPTIONS}
                allowClear={false}
                lg={8}
              />
              <Col xs={24} lg={8}>
                <Form.Item
                  name='tax_inclusive'
                  label='Prices Include Tax'
                  valuePropName='checked'
                >
                  <Switch />
                </Form.Item>
              </Col>
              <Col xs={24} lg={8}>
                <Form.Item
                  name='auto_print_receipt'
                  label='Auto Print POS Receipt'
                  valuePropName='checked'
                >
                  <Switch />
                </Form.Item>
              </Col>
              <Col xs={24} lg={8}>
                <Form.Item
                  name='show_logo_on_receipt'
                  label='Show Logo on Receipt'
                  valuePropName='checked'
                >
                  <Switch />
                </Form.Item>
              </Col>
            </Row>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          {sectionTitle('Inventory & Invoicing')}
          <div style={cardStyle}>
            <Row gutter={[16, 8]}>
              <FormInputNumber
                name='safety_stock'
                label='Global Safety Stock Alert'
                placeholder='5'
                min={0}
                precision={0}
                lg={8}
              />
              <Col xs={24} lg={16}>
                <Form.Item
                  name='allow_negative_stock'
                  label='Allow Negative Stock on Sales'
                  valuePropName='checked'
                >
                  <Switch />
                </Form.Item>
              </Col>
              <Col xs={24} lg={8}>
                <Form.Item
                  name='require_open_cash_drawer'
                  label='Require Open Cash Drawer for POS Cash Sales'
                  valuePropName='checked'
                >
                  <Switch />
                </Form.Item>
              </Col>
              <Col xs={24} lg={8}>
                <Form.Item
                  name='blind_cash_drawer_close'
                  label='Blind Cash Drawer Close (Hide Expected Cash)'
                  valuePropName='checked'
                >
                  <Switch />
                </Form.Item>
              </Col>
              <FormInputTextArea
                name='invoice_footer_text'
                label='Invoice Footer Note'
                placeholder='Thank you for your business!'
                lg={24}
              />
            </Row>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          {sectionTitle('Brand Logos & Icons')}
          <div style={cardStyle}>
            <Row gutter={[16, 16]}>
              <FormFileUpload
                label='Company Brand Logo'
                name='logo'
                maxCount={1}
                accept='image/*'
                lg={12}
              />
              <FormFileUpload
                label='System Favicon'
                name='favicon'
                maxCount={1}
                accept='image/*'
                lg={12}
              />
            </Row>
          </div>
        </div>

        {can_update && <FromSubmit text='Save Changes' loading={updating} />}
      </Form>
    </div>
  );
};

export default AppConfigList;
