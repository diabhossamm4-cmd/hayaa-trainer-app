import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, View } from "react-native";
import { tokenStorage, userStorage } from "../src/utils/storage";

export default function Index() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkIntro = async () => {
      try {
        const [accessToken, user] = await Promise.all([
          tokenStorage.getAccessToken(),
          userStorage.getUser(),
        ]);

        setTimeout(() => {
          if (accessToken && user) {
            // router.replace("/(auth)/login");
            router.replace("/(tabs)/dashboard");
          } else {
            router.replace("./welcome");
          }
          setLoading(false);
        }, 3000);
      } catch (e) {
        router.replace("./welcome");
      }
    };
    checkIntro();
  }, [router]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#407d99bd]">
        {/* Centered GIF */}
        <Image
          className="mb-14"
          source={require("../assets/images/hayaa.png")}
          style={{ width: 290, height: 290 }}
          resizeMode="contain"
        />

        {/* Logo positioned at the bottom */}
        <View className="bottom-16 w-full items-center">
          {/* <Image
          source={require("../assets/icons/hayaa.png")}
          style={{ width: 130, height: 50 }}
          resizeMode="contain"
        /> */}
        </View>
        {/* <Text className="text-[44px] font-mediam pt-[290px]">jaudi</Text> */}
      </View>
    );
  }

  return null;
}
