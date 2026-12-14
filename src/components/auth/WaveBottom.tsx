import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface WaveBottomProps {
  height?: number;
  color?: string;
}

export const WaveBottom: React.FC<WaveBottomProps> = ({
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
          d="M0,80 Q90,110 180,80 T360,80 L360,120 L0,120 Z"
          fill={color}
        />
      </Svg>
    </View>
  );
};

export default WaveBottom;
