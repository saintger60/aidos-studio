---
id: ml-pipeline
title: ML Pipeline Protocol
triggers: [ml pipeline, mlops, feature store, model training, model serving, mlflow, kubeflow]
domains: [ml, data]
taskTypes: [infra-setup, feature]
weight: 5
---

# ML Pipeline Protocol

## Pipeline Stages

```
Data Prep → Feature Engineering → Training → Evaluation → Registration → Serving → Monitoring
```

Each stage is a discrete step in an orchestrated workflow (Airflow/Kubeflow/Metaflow).

## Training Orchestration

```python
# Metaflow flow example
from metaflow import FlowSpec, step, Parameter, current

class TrainingFlow(FlowSpec):

    model_name = Parameter('model_name', required=True)
    experiment_name = Parameter('experiment', default='default')

    @step
    def start(self):
        self.run_id = current.run_id
        self.next(self.prepare_data)

    @step
    def prepare_data(self):
        # feature store pull
        self.features = feature_store.get_training_set(
            entity='user', label='churn', cutoff_date=self.cutoff
        )
        self.next(self.train)

    @step
    def train(self):
        import mlflow
        with mlflow.start_run(run_name=self.run_id):
            self.model = train_model(self.features)
            mlflow.log_params(self.model.params)
            mlflow.log_metrics(evaluate(self.model, self.features.test))
            mlflow.sklearn.log_model(self.model, 'model')
        self.next(self.evaluate)

    @step
    def evaluate(self):
        metrics = evaluate(self.model, self.features.test)
        if metrics['auc'] < 0.70:
            raise Exception(f"Model quality gate failed: AUC={metrics['auc']}")
        self.metrics = metrics
        self.next(self.register)

    @step
    def register(self):
        mlflow.register_model(
            f"runs:/{self.run_id}/model",
            self.model_name,
        )
        self.next(self.end)
```

## MLflow Experiment Tracking

```python
import mlflow

mlflow.set_tracking_uri(os.environ['MLFLOW_TRACKING_URI'])
mlflow.set_experiment(f"{domain}/{model_name}")

with mlflow.start_run(tags={'team': 'ml', 'env': 'prod'}):
    # Log everything before training
    mlflow.log_params({
        'learning_rate': lr,
        'max_depth': max_depth,
        'n_estimators': n_estimators,
        'feature_set_version': '2.1.0',
        'train_cutoff': str(cutoff_date),
    })

    model = train(...)

    # Log metrics
    mlflow.log_metrics({
        'auc': auc_score,
        'precision': precision,
        'recall': recall,
        'f1': f1,
        'train_samples': len(X_train),
    })

    # Log artifact
    mlflow.sklearn.log_model(model, 'model', input_example=X_train[:5])
```

## Model Versioning & Registry

```python
# Promote to staging
client = mlflow.MlflowClient()
client.transition_model_version_stage(
    name="churn-predictor",
    version="12",
    stage="Staging",
    archive_existing_versions=False,
)

# Promote to production (after validation)
client.transition_model_version_stage(
    name="churn-predictor",
    version="12",
    stage="Production",
    archive_existing_versions=True,  # archive previous prod
)
```

Stages: `None → Staging → Production → Archived`. No skipping Staging.

## Quality Gates

| Metric     | Minimum Threshold | Blocking |
|------------|-------------------|----------|
| AUC-ROC    | 0.70              | yes      |
| Precision  | 0.65              | yes      |
| Training samples | > 10,000   | yes      |
| Drift vs baseline | < 5% delta | warn    |

Gate failure = model not registered. Alert to #ml-alerts channel.

## A/B Model Testing

```yaml
# Seldon SeldonDeployment
predictors:
  - name: challenger
    traffic: 10
    graph:
      name: churn-predictor-v13
  - name: champion
    traffic: 90
    graph:
      name: churn-predictor-v12
```

A/B traffic split managed in serving layer. Metric comparison after 48h minimum. Promote challenger if improvement > 2% on primary metric.

## Shadow Mode

```python
# Shadow deployment — challenger runs but predictions discarded
class ShadowPredictor:
    def predict(self, features):
        primary = self.champion.predict(features)

        # Fire and forget — don't block on challenger
        asyncio.ensure_future(
            self._shadow_predict(features, primary)
        )
        return primary

    async def _shadow_predict(self, features, primary_result):
        try:
            challenger_result = await self.challenger.predict(features)
            metrics.record_shadow_comparison(primary_result, challenger_result)
        except Exception as e:
            logger.warn({'err': e}, 'Shadow prediction failed')
```

Shadow mode mandatory before promoting any model with > 10% metric change.

## Feature Store

```python
# Feast feature retrieval
from feast import FeatureStore

store = FeatureStore(repo_path="./feature_repo")

training_df = store.get_historical_features(
    entity_df=entity_df,
    features=[
        "user_features:total_orders_30d",
        "user_features:avg_order_value",
        "user_features:days_since_last_order",
    ],
).to_df()
```

Features versioned in feature store. No ad-hoc feature computation in training scripts.

## Claude Kurallari

- Model'i quality gate geçmeden registry'e kaydetme
- MLflow'da `log_params` ve `log_metrics` atlama — her run tam dokumante edilmeli
- Staging stage'ini atlayarak direkt production'a promote etme
- Shadow mode'u atlatarak direkt A/B'ye gecme (> 10% metrik degisimde)
- Feature'lari training script'ine inline compute etme — feature store kullan
- Trained model artifact'ini git'e commit etme — MLflow'da sakla
- `archive_existing_versions=True` olmadan yeni prod model promote etme
