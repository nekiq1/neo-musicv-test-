[Setup]
AppName=Neo Music
AppVersion=0.1.0
DefaultDirName={autopf}\Neo Music
DefaultGroupName=Neo Music
OutputDir=..\dist
OutputBaseFilename=NeoMusic-Setup
Compression=lzma
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64compatible

[Files]
Source: "..\build\windows\x64\runner\Release\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\Neo Music"; Filename: "{app}\neo_music.exe"
Name: "{autodesktop}\Neo Music"; Filename: "{app}\neo_music.exe"
