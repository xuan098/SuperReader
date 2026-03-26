from PIL import Image
import os

icon_sizes = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192,
}

base_path = r'd:\php\txt\NovelReader\android\app\src\main\res'
icon_path = r'd:\php\txt\NovelReader\icon.ico'

img = Image.open(icon_path)
if img.mode != 'RGBA':
    img = img.convert('RGBA')

for folder, size in icon_sizes.items():
    folder_path = os.path.join(base_path, folder)
    os.makedirs(folder_path, exist_ok=True)
    
    resized = img.resize((size, size), Image.Resampling.LANCZOS)
    
    resized.save(os.path.join(folder_path, 'ic_launcher.png'), 'PNG')
    resized.save(os.path.join(folder_path, 'ic_launcher_round.png'), 'PNG')
    print(f'Generated {folder}: {size}x{size}')

print('All icons generated successfully!')
