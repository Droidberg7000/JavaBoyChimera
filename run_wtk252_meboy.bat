@echo off
REM Legacy MeBoy Wireless Toolkit 2.5.2 build script
echo [LEGACY MEBOY] Building MIDP 2.0 JAR for Java ME...
javac -source 1.3 -target 1.3 -classpath %WTK_HOME%\lib\midpapi20.jar -d build\classes MeBoy\src\*.java
preverify -classpath %WTK_HOME%\lib\midpapi20.jar -d build\preverified build\classes
jar cvfm dist\MeBoy.jar MeBoy\resources\META-INF\MANIFEST.MF -C build\preverified .
echo Build complete: dist\MeBoy.jar
