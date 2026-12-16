import LegalDocument from '@/modules/legal/legal-document';

export default function Show({ document }: { document: string }) {
    return <LegalDocument html={document} />;
}
