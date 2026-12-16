---
title: "Feature Scaling  - Standardization"
module: "Feature Engineering"
order: 2
level: "Foundational"
publishedAt: "2026-12-14"
updatedAt: "2026-12-16"
summary: "The process of scaling and standardize all the independent features present in the data into small fixed range like -1 to 1 using various algorithms and techniques to prevent more dependency of the model on one particular feature is called feature scaling.  Standardization is mean centering + scaling by a factor of its mean deviation."
---
The process of scaling and standardize all the independent features present in the data into small fixed range like -1 to 1 using various algorithms and techniques like minmax scaling, standardization and normalization to prevent more dependency of the model on one particular feature is called feature scaling. Today we are going to learn about the most important technique in feature scaling which is the Standardization technique. 

## Why do we need feature scaling?

At times the scale of the input columns, suppose the scales of (Age, Salary) here are quite different. Thus in algorithms where you have to find the euclidiean distance between two points, like in  KNN using the $\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$
 formula, the Salary factor dominates the prediction more than the age factor . To avoid this, you generally scale all the columns between small ranges like -1 to 1 using various techniques like Minmax scaling, standardization, normalization, etc.  

```mermaid
graph TD
  A[Feature Scaling]-->B[Standardization or Z score Normalization]
  A[Feature Scaling]-->C[Normalization]
  C[Normalization]-->D[Minmax scaler]
  C[Normalization]-->E[Robust Scaler]
  
  
```

## Standardization by intuition

Lets say we have two input features called Age and Salary which contains the respective age and salary of all the employees in a dataset.

So now, we will standardize the age and salary using the following formula into a new column called Age’ and do the same with the Salary into a new column called Salary’ 

$$
X_i' = \frac{X_i - \bar{X}}{\sigma}
$$

Where $x_i$ is the elements of the column we want to standardize, $\bar{X}$ is the mean of all the values in the column and $\sigma$ is the standard deviation of all the values in the column. 



![image](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432844597-image.webp)

The speciality of this standardized scores are that, the mean $(\mu)$ of this new standardized column will be always equal to zero and the standard deviation $(\sigma)$  of this new column will always be equal to one. 

The geometric intuition behind this is something like this, 

If we plot the columns (Age, Salary) on a graph, along with their means, we will get something like this:



![image 1](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432877512-image-1.webp)

where the red cross symbolizes the mean point of the data. And after z-score normalization it looks something like this:


![image 2](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432892568-image-2.webp)

Thus, the mean has shifted to the origin (0,0).

So, in short, Standardization is the process of mean centering the data and then scaling it by a factor of its standard deviation. 

## Real world example and Code for standardizing data

 It is always recommended to make a train-test split before feature scaling the data set. The code for making a train-test split is:  

```python
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(df.drop('Purchased', axis=1),
                                                    df['Purchased'],
                                                    test_size=0.3,
                                                    random_state=0)

X_train.shape, X_test.shape
```

And after this we use the StandardScaler class from Scikitlearn to scale our data as 

```python
from sklearn.preprocessing import StandardScaler

scaler = StandardScaler()

# fit the scaler to the train set, it will learn the parameters
scaler.fit(X_train)

# transform train and test sets
X_train_scaled = scaler.transform(X_train)
X_test_scaled = scaler.transform(X_test)
```

Notice something, we learn from only the X_train or the training dataset but scale both the X_train and the X_test  or the testing dataset. Now check the following scatter plot showing the mean centering effect on our data before and after,


![image 3](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432919666-image-3.webp)

Also, if we plot the probability density graph for the age and estimated salary, you will find that the  plot before scaling was totally incomparable and uneasy to see and operate on, while the plot after scaling is very much what we need to see 



![image 4](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432935298-image-4.webp)

In the same way, if you look at the following distribution plot, you will find that both the plots have the same shape, only change is their scales. 


![image 5](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432942405-image-5.webp)


![image 6](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432950729-image-6.webp)

## Why is scaling  important?

Scaling increases the accuracy of certain algorithms like Logistic regression, KNN for training our model. While on the other hand, scaling also does not have any effect upon certain algorithms like Decision Tree Classifier. 

## Effects of outliers

For adding serious outliers in our data I am adding outlier data in the dataframe, and then plot a scatter

```python
df = pd.concat([df, pd.DataFrame({'Age':[5,90,95],'EstimatedSalary':[1000,250000,350000],'Purchased':[0,1,1]})], ignore_index=True)
plt.scatter(df['Age'], df['EstimatedSalary'])dplt.scatter(df['Age'], df['EstimatedSalary'])
```


![image 7](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432966709-image-7.webp)

We can clearly see the three outliers we added here, now we again do the usual steps of remaking the train-test split and then scaling the data using StandardScaler, and then we plot a scatter of before scaling and after training, 


![image 8](https://pub-1a8ccb33c2304dfd8940cd1370a20a03.r2.dev/ml/feature-scaling-standardization/1797432977943-image-8.webp)

From this we can clearly see that, scaling has no direct effect on the outliers, so it is very **necessary to handle them explicitly**. 

## When to use standardization?

Blindly apply standardization to algorithms like K-Means, K-Nearest-Neighbours, Principal component Analysis (PCA), Artificial Neural Network and gradient descent.

In K-Means and K-Nearest-Neighbours because the Euclidean distance is calculated, in PCA to get the feature with the maximum variance. In ANNs to apply gradient descent and in gradient descent, scaling helps to calculate theta faster and thus the learning rate in the update equation of Stochastic gradient descent  is same for every parameter.
