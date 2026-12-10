// SPDX-License-Identifier: LicenseRef-Blockscout

// Snow inside the hero banner. The parent must be position:relative with its own border-radius;
// the hero content must be positioned (position:relative) to paint above the canvas.

import { Box, chakra } from '@chakra-ui/react';
import React from 'react';

import { Snow } from './snow';

const XmasSnow = () => {
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (!ref.current) {
      return;
    }
    const snow = new Snow(ref.current);
    return () => {
      snow.destroy();
    };
  }, []);

  return (
    <Box position="absolute" inset={ 0 } borderRadius="inherit" overflow="hidden" pointerEvents="none">
      <chakra.canvas ref={ ref } aria-hidden="true" position="absolute" inset={ 0 } w="100%" h="100%" display="block"/>
    </Box>
  );
};

export default React.memo(XmasSnow);
