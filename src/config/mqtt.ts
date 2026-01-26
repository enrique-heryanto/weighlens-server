import { mqtt, iot } from 'aws-iot-device-sdk-v2';
import path from 'path';

async function createMqttClient() {
  const endpoint = process.env.AWS_IOT_ENDPOINT;
  const certPath = process.env.AWS_CERT;
  const keyPath = process.env.AWS_KEY;
  const caPath = process.env.AWS_CA;

  if (!endpoint || !certPath || !keyPath || !caPath) {
    throw new Error('AWS IoT configuration is missing in environment variables');
  }

  const builder = iot.AwsIotMqttConnectionConfigBuilder.new_mtls_builder_from_path(
    path.join(__dirname, '/../../', certPath),
    path.join(__dirname, '/../../', keyPath)
  );

  builder.with_certificate_authority_from_path(undefined, path.join(__dirname, '/../../', caPath));
  builder.with_clean_session(true);
  builder.with_client_id('weighlens-backend');
  builder.with_endpoint(endpoint);

  const config = builder.build();
  const client = new mqtt.MqttClient();
  return client.new_connection(config);
}

export { createMqttClient };