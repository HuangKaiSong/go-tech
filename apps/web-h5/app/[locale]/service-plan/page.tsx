import type { PackageBizCode } from '@go-tech/types';
import Footer from '@/app/components/Footer';
import Header from '@/app/components/v2/Header';
import servicePlanBg from '@/assets/service-plan-bg.jpg';
import { captureServerError } from '@/lib/browser-monitor/server';
import { getBaseUrl } from '@/lib/http';
import { serverPlatformFetch } from '@/lib/server-fetch';
import { DynamicText } from '../../components/DynamicI18nText';
import ServicePlanCatalog from './service-plan-catalog';
import { buildServicePlanCatalog } from './service-plan-data';

async function loadServicePlanCatalog(product: PackageBizCode) {
  const baseUrl = await getBaseUrl();
  try {
    const response = await serverPlatformFetch(`${baseUrl}/go-tech/platform/platformPackage/enabledList`);
    return buildServicePlanCatalog(await response.json(), product);
  } catch (error) {
    await captureServerError(error);
    return buildServicePlanCatalog(null, product);
  }
}

const ServicePlan = async ({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) => {
  const productParam = (await searchParams).product;
  const requestedProduct = Array.isArray(productParam) ? productParam[0] : productParam;
  const product: PackageBizCode = requestedProduct === 'hr' ? 'hr' : 'pms';
  const catalog = await loadServicePlanCatalog(product);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="relative py-16 bg-cover bg-center" style={{ backgroundImage: `url(${servicePlanBg.src})` }}>
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-primary mb-2">
            <DynamicText text="服務計劃" />
          </h1>
          <p className="text-lg text-primary/80">Service plan</p>
        </div>
      </section>

      <ServicePlanCatalog product={product} {...catalog} />
      <Footer />
    </div>
  );
};

export default ServicePlan;
