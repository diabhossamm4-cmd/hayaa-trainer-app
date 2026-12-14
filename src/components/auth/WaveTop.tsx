import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface WaveTopProps {
  height?: number;
  color?: string;
}

export const WaveTop: React.FC<WaveTopProps> = ({
  height = 120,
  color = '#1A5CFF',
}) => {
  return (
    <View style={{ height, width: '100%', overflow: 'hidden' }}>
      <Svg
        height={height}
        width="100%"
        viewBox="0 0 360 120"
        preserveAspectRatio="none"
      >
        <Path
          d="M0,40 Q90,10 180,40 T360,40 L360,0 L0,0 Z"
          fill={color}
        />
      </Svg>
    </View>
  );
};

export default WaveTop;
