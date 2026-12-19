import { useTranslation } from 'react-i18next';

export function ErrorMessage({ error }: { error: Error }) {
  const { t } = useTranslation();
  return (
    <p role="alert" className="m-0 px-3.5 py-6 text-fail">
      {t('errors.generic', { message: error.message })}
    </p>
  );
}
