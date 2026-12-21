// SPDX-License-Identifier: LicenseRef-Blockscout

import Head from 'next/head';
import React from 'react';

import type { Props as PageProps } from 'src/server/getServerSideProps/handlers';

import * as metadata from 'src/shell/metadata';

import config from 'src/config';
import type { Route } from 'src/shared/router/routes';

interface Props<Pathname extends Route['pathname']> {
  pathname: Pathname;
  query?: PageProps<Pathname>['query'];
  apiData?: PageProps<Pathname>['apiData'];
}

const PageMetadata = <Pathname extends Route['pathname']>(props: Props<Pathname>) => {
  const { title, description, opengraph, canonical } = metadata.generate(props, props.apiData);

  return (
    <Head>
      <title>{ title }</title>
      <meta name="description" content={ description }/>
      { canonical && <link rel="canonical" href={ canonical }/> }

      { /* OG TAGS */ }
      <meta property="og:title" content={ opengraph.title }/>
      { opengraph.description && <meta property="og:description" content={ opengraph.description }/> }
      { opengraph.imageUrl && (
        <>
          <meta property="og:image" content={ opengraph.imageUrl }/>
          { /* Size recommended for NEXT_PUBLIC_OG_IMAGE_URL in docs/ENVS.md */ }
          <meta property="og:image:width" content="1200"/>
          <meta property="og:image:height" content="600"/>
        </>
      ) }
      <meta property="og:type" content="website"/>

      { /* Twitter Meta Tags */ }
      <meta name="twitter:title" content={ opengraph.title }/>
      { opengraph.description && <meta name="twitter:description" content={ opengraph.description }/> }
      <meta property="twitter:domain" content={ config.app.host }/>
      { opengraph.imageUrl ? (
        <>
          <meta name="twitter:card" content="summary_large_image"/>
          <meta property="twitter:image" content={ opengraph.imageUrl }/>
        </>
      ) : (
        <>
          <meta name="twitter:card" content="summary"/>
          <meta property="twitter:image" content={ config.app.baseUrl + '/assets/favicon/android-chrome-192x192.png' }/>
        </>
      ) }

      { /* Prevent auto zoom in inputs on mobile */ }
      <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"/>
    </Head>
  );
};

export default PageMetadata;
