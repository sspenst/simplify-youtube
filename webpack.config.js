const CopyPlugin = require('copy-webpack-plugin');
const path = require('path');

module.exports = {
  mode: 'production',
  experiments: {
    typescript: true,
  },
  entry: {
    background: './src/background.ts',
    content: './src/content.ts',
    popup: './src/popup.ts',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].bundle.js',
  },
  module: {
    rules: [
      {
        test: /\.css$/i,
        include: path.resolve(__dirname, 'src'),
        use: ['style-loader', 'css-loader', 'postcss-loader'],
      },
    ],
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: 'src',
          globOptions: {
            ignore: [
              '**/*.ts',
              '**/*.svg',
              '**/popup.css',
            ]
          },
        },
      ],
    }),
  ],
  resolve: {
    extensions: ['.ts'],
  },
  watchOptions: {
    ignored: ['**/dist', '**/node_modules']
  }
};
